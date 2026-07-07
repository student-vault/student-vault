import { useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
} from '@tanstack/react-table';
import { ArrowUp, ArrowDown, ArrowUpDown, Eye, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TableSkeleton, EmptyState } from '../ui/Skeleton';

const columnHelper = createColumnHelper();

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function StudentTable({
  data,
  isLoading,
  sorting,
  onSortingChange,
  rowSelection,
  onRowSelectionChange,
  onDelete,
  canDelete,
}) {
  const columns = useMemo(
    () => [
      columnHelper.display({
        id: 'select',
        header: ({ table }) => (
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-surface-border text-navy-500"
            checked={table.getIsAllRowsSelected()}
            onChange={table.getToggleAllRowsSelectedHandler()}
          />
        ),
        cell: ({ row }) => (
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-surface-border text-navy-500"
            checked={row.getIsSelected()}
            onChange={row.getToggleSelectedHandler()}
          />
        ),
        size: 40,
      }),
      columnHelper.accessor('firstName', { header: 'First Name' }),
      columnHelper.accessor('surname', { header: 'Surname' }),
      columnHelper.accessor('email', { header: 'Email' }),
      columnHelper.accessor('phone', {
        header: 'Phone',
        cell: (info) => info.getValue() || '—',
      }),
      columnHelper.accessor('dob', { header: 'Date of Birth', cell: (info) => formatDate(info.getValue()) }),
      columnHelper.accessor('createdAt', { header: 'Date Added', cell: (info) => formatDate(info.getValue()) }),
      columnHelper.accessor('updatedAt', { header: 'Last Updated', cell: (info) => formatDate(info.getValue()) }),
      columnHelper.display({
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            <Link
              to={`/students/${row.original.id}`}
              className="rounded p-1.5 text-ink-500 hover:bg-surface-card hover:text-navy-500"
              title="View"
            >
              <Eye size={16} />
            </Link>
            <Link
              to={`/students/${row.original.id}?edit=1`}
              className="rounded p-1.5 text-ink-500 hover:bg-surface-card hover:text-navy-500"
              title="Edit"
            >
              <Pencil size={16} />
            </Link>
            {canDelete && (
              <button
                onClick={() => onDelete(row.original)}
                className="rounded p-1.5 text-ink-500 hover:bg-danger/10 hover:text-danger"
                title="Delete"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        ),
      }),
    ],
    [canDelete, onDelete]
  );

  const table = useReactTable({
    data,
    columns,
    state: { sorting, rowSelection },
    onSortingChange,
    onRowSelectionChange,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true,
    enableRowSelection: true,
    getRowId: (row) => row.id,
  });

  if (isLoading) {
    return (
      <div className="rounded-card bg-white shadow-card">
        <TableSkeleton />
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="rounded-card bg-white shadow-card">
        <EmptyState
          title="No students found"
          description="Try adjusting your search or filters, or add a new student to get started."
        />
      </div>
    );
  }

  return (
    <div className="scrollbar-thin overflow-x-auto rounded-card bg-white shadow-card">
      <table className="w-full min-w-[900px] border-collapse text-left text-sm">
        <thead className="sticky top-0 z-10 bg-surface-card">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const sortable = header.column.id !== 'select' && header.column.id !== 'actions';
                const sortDir = header.column.getIsSorted();
                return (
                  <th
                    key={header.id}
                    className="whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-500"
                  >
                    {sortable ? (
                      <button
                        className="flex items-center gap-1 hover:text-ink-900"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {sortDir === 'asc' && <ArrowUp size={13} />}
                        {sortDir === 'desc' && <ArrowDown size={13} />}
                        {!sortDir && <ArrowUpDown size={13} className="opacity-30" />}
                      </button>
                    ) : (
                      flexRender(header.column.columnDef.header, header.getContext())
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-surface-border">
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="transition-colors hover:bg-surface-card/60">
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="whitespace-nowrap px-4 py-3 text-ink-700">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
