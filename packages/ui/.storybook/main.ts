import type { StorybookConfig } from "@storybook/react-vite";

// Storybook: a web that shows every component of the library with examples (stories).
// Run it with "npm run storybook". The stories are the files *.stories.tsx
const config: StorybookConfig = {
  framework: "@storybook/react-vite",
  stories: ["../src/**/*.stories.tsx"],
};

export default config;
