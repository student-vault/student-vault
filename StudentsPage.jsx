import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus, Download, Printer, Trash2, Search, X } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { StudentTable } from '../components/students/StudentTable';
import { AddStudentModal } from '../components/students/AddStudentModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Button } from '../components/ui/Button';

const FILTERS = [
  { value: '', label: 'All Students' },
  { value: 'recently-added', label: 'Recently Added' },
  { value: 'recently-updated', label: 'Recently Updated' },
  { value: 'alphabetical', label: 'Alphabetical' },
];

const PAGE_SIZE = 25;

export function StudentsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [sorting, setSorting] = useState([{ id: 'createdAt', desc: true }]);
  const [rowSelection, setRowSelection] = useState({});
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const searchInputRef = useRef(null);
  const debouncedSearch = useDebounce(search, 300);

  // Ctrl+K / Cmd+K focuses the search box from anywhere on the page
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => setPage(1), [debouncedSearch, filter]);

  const sortBy = sorting[0]?.id || 'createdAt';
  const sortDir = sorting[0]?.desc ? 'desc' : 'asc';
  const effectiveFilter = filter === 'alphabetical' ? '' : filter;

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['students', { page, search: debouncedSearch, filter: effectiveFilter, sortBy, sortDir }],
    queryFn: async () => {
      const params = {
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch,
        filter: effectiveFilter,
        sortBy: filter === 'alphabetical' ? 'surname' : sortBy,
        sortDir: filter === 'alphabetical' ? 'asc' : sortDir,
      };
      const { data } = await api.get('/api/students', { params });
      return data;
    },
    keepPreviousData: true,
  });

  const students = data?.data || [];
  const total = data?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const selectedIds = Object.keys(rowSelection).filter((id) => rowSelection[id]);

  const canDelete = user?.role === 'ADMIN' || user?.canDelete;

  const refetchAll = () => {
    queryClient.invalidateQueries({ queryKey: ['students'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/api/students/${deleteTarget.id}`);
      toast.success('Student deleted.');
      setDeleteTarget(null);
      refetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not delete student.');
    }
  };

  const handleBulkDelete = async () => {
    try {
      await api.post('/api/students/bulk-delete', { ids: selectedIds });
      toast.success(`${selectedIds.length} student(s) deleted.`);
      setRowSelection({});
      setBulkDeleteOpen(false);
      refetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not delete selected students.');
    }
  };

  const handleExportCsv = () => {
    window.open(`${api.defaults.baseURL}/api/students/export/csv`, '_blank');
  };

  const handleBulkExportCsv = () => {
    const selected = students.filter((s) => selectedIds.includes(s.id));
    const header = ['First Name', 'Surname', 'Email', 'Phone', 'Date of Birth'];
    const rows = selected.map((s) =>
      [s.firstName, s.surname, s.email, s.phone || '', s.dob ? s.dob.slice(0, 10) : ''].join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'selected-students.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-6xl pb-24">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-ink-900">Students</h1>
          <p className="mt-1 text-sm text-ink-500">{total} total record{total === 1 ? '' : 's'}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={handleExportCsv}>
            <Download size={16} /> Export CSV
          </Button>
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer size={16} /> Print
          </Button>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            ref={searchInputRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone, address, notes… (Ctrl+K)"
            className="w-full rounded-control border border-surface-border bg-white py-2.5 pl-9 pr-9 text-sm focus:border-navy-500 focus:outline-none focus:ring-2 focus:ring-navy-500/20"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-control border border-surface-border bg-white px-3 py-2.5 text-sm focus:border-navy-500 focus:outline-none focus:ring-2 focus:ring-navy-500/20"
        >
          {FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      {selectedIds.length > 0 && (
        <div className="mt-3 flex items-center justify-between rounded-control bg-navy-50 px-4 py-2.5 text-sm text-navy-500">
          <span>{selectedIds.length} selected</span>
          <div className="flex gap-2">
            <button onClick={handleBulkExportCsv} className="font-medium hover:underline">
              Export selected
            </button>
            {canDelete && (
              <button
                onClick={() => setBulkDeleteOpen(true)}
                className="flex items-center gap-1 font-medium text-danger hover:underline"
              >
                <Trash2 size={14} /> Delete selected
              </button>
            )}
          </div>
        </div>
      )}

      <div className="mt-4">
        <StudentTable
          data={students}
          isLoading={isLoading}
          sorting={sorting}
          onSortingChange={setSorting}
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
          onDelete={setDeleteTarget}
          canDelete={canDelete}
        />
      </div>

      {!isLoading && students.length > 0 && (
        <div className="mt-4 flex items-center justify-between text-sm text-ink-500">
          <span>
            Page {page} of {totalPages} {isFetching && '· updating…'}
          </span>
          <div className="flex gap-2">
            <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button
              variant="secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <button
        onClick={() => setAddOpen(true)}
        className="fixed bottom-6 right-6 flex items-center gap-2 rounded-full bg-navy-500 px-5 py-3.5 text-sm font-medium text-white shadow-popover transition-transform hover:scale-[1.03] hover:bg-navy-600"
      >
        <Plus size={18} /> Add Student
      </button>

      <AddStudentModal open={addOpen} onClose={() => setAddOpen(false)} onCreated={refetchAll} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete student?"
        description={`This will permanently remove ${deleteTarget?.firstName} ${deleteTarget?.surname}'s record. This cannot be undone.`}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        title="Delete selected students?"
        description={`This will permanently remove ${selectedIds.length} student record(s). This cannot be undone.`}
      />
    </div>
  );
}
