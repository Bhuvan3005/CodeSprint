function problem(number, title, slug, technique, intuition, explanation, time, space, cpp, java, python) {
  return {
    number, title, slug,
    editorial: { intuition, approaches: [{ title: technique, explanation, time, space, code: { cpp, java, python } }] },
  };
}

module.exports = problem;
