import { NextRequest, NextResponse } from "next/server";
import { TableState, TableResponse } from "@/types/table";

// Mock user data
const MOCK_USERS = Array.from({ length: 150 }, (_, i) => ({
  id: i + 1,
  name: `User ${i + 1}`,
  email: `user${i + 1}@example.com`,
  role: ["Admin", "User", "Guest"][i % 3],
  status: ["Active", "Inactive", "Pending"][i % 3],
  createdAt: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
  department: ["Engineering", "Sales", "Marketing", "Support"][i % 4],
}));

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const state: TableState = {
    page: parseInt(searchParams.get("page") || "1", 10),
    limit: parseInt(searchParams.get("limit") || "10", 10),
    search: searchParams.get("search") || "",
    sort_by: searchParams.get("sort_by") || undefined,
    sort_order: (searchParams.get("sort_order") as "asc" | "desc") || undefined,
    status: searchParams.get("status") || undefined,
    role: searchParams.get("role") || undefined,
  };

  // Filter data
  let filteredData = [...MOCK_USERS];

  if (state.search) {
    const searchLower = state.search.toLowerCase();
    filteredData = filteredData.filter(
      (user) =>
        user.name.toLowerCase().includes(searchLower) ||
        user.email.toLowerCase().includes(searchLower) ||
        user.department.toLowerCase().includes(searchLower)
    );
  }

  if (state.status) {
    filteredData = filteredData.filter((user) => user.status === state.status);
  }

  if (state.role) {
    filteredData = filteredData.filter((user) => user.role === state.role);
  }

  // Sort data
  if (state.sort_by) {
    filteredData.sort((a, b) => {
      const aValue = (a as any)[state.sort_by!];
      const bValue = (b as any)[state.sort_by!];
      const comparison = aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      return state.sort_order === "desc" ? -comparison : comparison;
    });
  }

  // Paginate data
  const startIndex = (state.page - 1) * state.limit;
  const endIndex = startIndex + state.limit;
  const paginatedData = filteredData.slice(startIndex, endIndex);

  // Simulate network delay
  await new Promise((resolve) => setTimeout(resolve, 300));

  const response: TableResponse<typeof MOCK_USERS[0]> = {
    data: paginatedData,
    total: filteredData.length,
    page: state.page,
    limit: state.limit,
  };

  return NextResponse.json(response);
}

