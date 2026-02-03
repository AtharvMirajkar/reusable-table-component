"use client";

import { ServerDataTable } from "@/components/server-data-table";
import { columns, type User } from "./columns";
import { TableState, TableResponse } from "@/types/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTableState } from "@/hooks/use-table-state";

async function fetchUsers(state: TableState): Promise<TableResponse<User>> {
  const params = new URLSearchParams();
  params.set("page", String(state.page));
  params.set("limit", String(state.limit));
  if (state.search) params.set("search", state.search);
  if (state.sort_by) params.set("sort_by", state.sort_by);
  if (state.sort_order) params.set("sort_order", state.sort_order);
  if (state.status) params.set("status", state.status);
  if (state.role) params.set("role", state.role);

  const response = await fetch(`/api/users?${params.toString()}`);
  if (!response.ok) {
    throw new Error("Failed to fetch users");
  }
  return response.json();
}

export default function UsersPage() {
  const { state, setFilter } = useTableState();

  const CustomFilters = () => (
    <div className="flex items-center gap-2">
      <Select
        value={state.status || "all"}
        onValueChange={(value) => setFilter("status", value === "all" ? undefined : value)}
      >
        <SelectTrigger className="w-[140px]">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Status</SelectItem>
          <SelectItem value="Active">Active</SelectItem>
          <SelectItem value="Inactive">Inactive</SelectItem>
          <SelectItem value="Pending">Pending</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={state.role || "all"}
        onValueChange={(value) => setFilter("role", value === "all" ? undefined : value)}
      >
        <SelectTrigger className="w-[140px]">
          <SelectValue placeholder="Role" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Roles</SelectItem>
          <SelectItem value="Admin">Admin</SelectItem>
          <SelectItem value="User">User</SelectItem>
          <SelectItem value="Guest">Guest</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <div className="container mx-auto py-10">
      <div className="mb-6 px-6">
        <h1 className="text-3xl font-bold">Users</h1>
        <p className="text-muted-foreground mt-2">
          Server-driven table with URL state management, sorting, filtering, and pagination.
        </p>
      </div>

      <ServerDataTable<User>
        columns={columns}
        fetchData={fetchUsers}
        customFilters={<CustomFilters />}
        enableColumnVisibility={true}
        enableRowSelection={true}
        enableExpandableRows={true}
        getRowId={(row) => String(row.id)}
        renderExpandedRow={(row) => (
          <div className="p-4 space-y-2">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-sm font-medium text-muted-foreground">ID:</span>
                <span className="ml-2">{row.id}</span>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">Email:</span>
                <span className="ml-2">{row.email}</span>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">Role:</span>
                <span className="ml-2">{row.role}</span>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">Status:</span>
                <span className="ml-2">{row.status}</span>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">Department:</span>
                <span className="ml-2">{row.department}</span>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">Created:</span>
                <span className="ml-2">{new Date(row.createdAt).toLocaleString()}</span>
              </div>
            </div>
          </div>
        )}
        onBulkAction={(selectedRows) => {
          alert(`Bulk action on ${selectedRows.length} rows`);
        }}
        bulkActionLabel="Delete Selected"
        pageSizeOptions={[10, 20, 50, 100]}
      />
    </div>
  );
}

