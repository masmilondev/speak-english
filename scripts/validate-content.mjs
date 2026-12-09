// Checks the course content against docs/speaking-course/CONTENT-GUIDE.md.
// Usage: node scripts/validate-content.mjs [--weeks 1,2,3]

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { isMainModule } from './is-main-module.mjs';
import {
  COURSE_FILE,
  METHOD_FILE,
  ROOT_PATH,
  TOOLKIT_FILE,
  missingFileError,
  pluralize,
  validateCourse,
  validateMethod,
  validateToolkit,
  validateWeekFile,
  weekFileName,
} from './lib/content-rules.mjs';

// The project root holds the content directory, so display names like content/course.json resolve
// against it no matter where the command is run from.
const PROJECT_ROOT = fileURLToPath(new URL('..', import.meta.url));
const USAGE = 'Usage: node scripts/validate-content.mjs [--weeks 1,2,3]';
const WEEK_NUMBER = /^[1-9]\d*$/;

/**
 * Validates parsed content. `weeks` maps a week number to its parsed week file, or to undefined
 * when the file is missing. Returns `{ file, path, message }` errors; an empty array means valid.
 */
export function validateContent({ course, weeks, toolkit, method } = {}) {
  const courseErrors = validateCourse(course);
  if (courseErrors.length > 0) return courseErrors;
  const weekFiles = weeks ?? {};
  const errors = course.weeks.flatMap((courseWeek) =>
    validateIfPresent(weekFiles[courseWeek.week], weekFileName(courseWeek.week), (data) =>
      validateWeekFile(data, courseWeek),
    ),
  );
  errors.push(...validateIfPresent(toolkit, TOOLKIT_FILE, validateToolkit));
  errors.push(...validateIfPresent(method, METHOD_FILE, validateMethod));
  return errors;
}

function validateIfPresent(data, file, validate) {
  return data === undefined ? [missingFileError(file)] : validate(data);
}

/** Returns `{ data }`, `{ missing: true }` for a file that does not exist, or `{ error }`. */
export async function readJsonFile(absolutePath, displayName) {
  let text;
  try {
    text = await readFile(absolutePath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return { missing: true };
    return fileError(displayName, `could not read file: ${error.message}`);
  }
  try {
    return { data: JSON.parse(text) };
  } catch (error) {
    return fileError(displayName, `invalid JSON: ${error.message}`);
  }
}

function fileError(file, message) {
  return { error: { file, path: ROOT_PATH, message } };
}

/** Parses "1,2,3" into unique week numbers, or returns null when any part is not a week number. */
export function parseWeekList(text) {
  const parts = text.split(',').map((part) => part.trim());
  if (!parts.every((part) => WEEK_NUMBER.test(part))) return null;
  return [...new Set(parts.map(Number))];
}

function parseCommandLine(args) {
  let values;
  try {
    ({ values } = parseArgs({ args, options: { weeks: { type: 'string' } }, strict: true }));
  } catch (error) {
    return { error: error.message };
  }
  if (values.weeks === undefined) return { weeks: null };
  const weeks = parseWeekList(values.weeks);
  return weeks === null ? { error: `invalid --weeks value "${values.weeks}"` } : { weeks };
}

function readContentFile(displayName) {
  return readJsonFile(path.join(PROJECT_ROOT, displayName), displayName);
}

function readFailure(result, file) {
  if (result.missing) return missingFileError(file);
  return result.error ?? null;
}

async function loadCourse() {
  const result = await readContentFile(COURSE_FILE);
  const failure = readFailure(result, COURSE_FILE);
  if (failure !== null) return { errors: [failure] };
  const errors = validateCourse(result.data);
  return errors.length > 0 ? { errors } : { course: result.data, errors: [] };
}

async function checkAllFiles() {
  const { course, errors: courseErrors } = await loadCourse();
  if (course === undefined) return { errors: courseErrors, filesChecked: 1 };
  const readErrors = [];
  const unreadable = new Set();
  const load = async (file) => {
    const result = await readContentFile(file);
    if (result.error) {
      readErrors.push(result.error);
      unreadable.add(file);
    }
    return result.data;
  };
  const weeks = {};
  for (const { week } of course.weeks) weeks[week] = await load(weekFileName(week));
  const toolkit = await load(TOOLKIT_FILE);
  const method = await load(METHOD_FILE);
  const ruleErrors = validateContent({ course, weeks, toolkit, method });
  const errors = [...readErrors, ...ruleErrors.filter((error) => !unreadable.has(error.file))];
  return { errors, filesChecked: course.weeks.length + 3 };
}

async function checkSelectedWeeks(weekNumbers) {
  const { course, errors: courseErrors } = await loadCourse();
  if (course === undefined) return { errors: courseErrors, filesChecked: 1 };
  const errors = [];
  for (const weekNumber of weekNumbers) errors.push(...(await checkOneWeek(course, weekNumber)));
  return { errors, filesChecked: weekNumbers.length + 1 };
}

async function checkOneWeek(course, weekNumber) {
  const file = weekFileName(weekNumber);
  const courseWeek = course.weeks.find((week) => week.week === weekNumber);
  if (courseWeek === undefined) {
    return [{ file, path: ROOT_PATH, message: `week ${weekNumber} is not in ${COURSE_FILE}` }];
  }
  const result = await readContentFile(file);
  const failure = readFailure(result, file);
  return failure === null ? validateWeekFile(result.data, courseWeek) : [failure];
}

function printResult({ errors, filesChecked }) {
  if (errors.length === 0) {
    console.log(`Content OK: ${pluralize(filesChecked, 'file')} checked.`);
    return;
  }
  for (const { file, path: errorPath, message } of errors) console.error(`${file}: ${errorPath}: ${message}`);
  const fileCount = new Set(errors.map((error) => error.file)).size;
  console.error(`${pluralize(errors.length, 'error')} in ${pluralize(fileCount, 'file')}.`);
  process.exitCode = 1;
}

async function main(args) {
  const options = parseCommandLine(args);
  if (options.error) {
    console.error(options.error);
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }
  const result = options.weeks ? await checkSelectedWeeks(options.weeks) : await checkAllFiles();
  printResult(result);
}

if (isMainModule(import.meta.url)) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
