import { defineConfig } from 'allure';

export default defineConfig({
  name: 'celiacmap.org QA',
  plugins: {
    awesome: {
      options: {
        reportName: 'celiacmap.org QA',
        reportLanguage: 'en',
        groupBy: ['parentSuite', 'suite', 'subSuite'],
      },
    },
  },
});
