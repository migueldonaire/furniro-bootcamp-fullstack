import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { fn } from "storybook/test";
import { Pagination } from "./Pagination";

// The examples of Pagination that Storybook shows. Each "export const" is one example.
const meta = {
  title: "Pagination",
  component: Pagination,
  // onPageChange is a fake function: Storybook shows its calls in the "Actions" tab
  args: { onPageChange: fn() },
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FewPages: Story = {
  args: { currentPage: 2, totalPages: 5 },
};

export const ManyPages: Story = {
  args: { currentPage: 7, totalPages: 13 },
};

// Like in the shop: "Anterior" and "Siguiente" instead of « »
export const ShopLabels: Story = {
  args: { currentPage: 2, totalPages: 5, previousLabel: "Anterior", nextLabel: "Siguiente" },
};

// You can click the pages: the example keeps the current page with useState
export const Interactive: Story = {
  args: { currentPage: 1, totalPages: 13 },
  render: function InteractivePagination(args) {
    const [page, setPage] = useState(args.currentPage);
    return <Pagination {...args} currentPage={page} onPageChange={setPage} />;
  },
};
