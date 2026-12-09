function isText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function isRoleplay(value) {
  return isText(value?.title) && isText(value?.scenario) && isText(value?.prompt);
}

/**
 * Loads every week's checkpoint role-play. Weeks that fail to load are reported in `failures`
 * (`{ week, error }`); when no week loads at all, the first failure is thrown.
 */
export async function loadRoleplays(content) {
  const course = await content.loadCourse();
  if (!Array.isArray(course?.weeks) || course.weeks.length === 0) {
    throw new Error('course.json lists no weeks');
  }

  const weeks = course.weeks;
  const results = await Promise.allSettled(weeks.map((week) => content.loadWeek(week.week)));
  const items = [];
  const failures = [];

  results.forEach((result, index) => {
    const { week, title: weekTitle } = weeks[index];
    if (result.status === 'rejected') {
      failures.push({ week, error: result.reason });
      return;
    }
    const roleplay = result.value?.checkpoint?.roleplay;
    if (!isRoleplay(roleplay)) {
      failures.push({ week, error: new Error(`Week ${week} has no complete role-play`) });
      return;
    }
    items.push({ week, weekTitle, title: roleplay.title, scenario: roleplay.scenario, prompt: roleplay.prompt });
  });

  if (items.length === 0) {
    throw failures[0].error;
  }
  return { items, failures };
}
