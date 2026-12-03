import React, { useMemo, useState } from 'react';
import { Department } from '../types/clinic';

interface DepartmentsPanelProps {
  departments: Department[];
  onAddDepartment: (input: {
    name: string;
    rooms: string;
    dailySlotCapacity: number;
    headDoctor: string;
  }) => void;
  onUpdateDepartment: (
    departmentId: string,
    updates: { rooms: string; dailySlotCapacity: number; active: boolean }
  ) => void;
}

export const DepartmentsPanel: React.FC<DepartmentsPanelProps> = ({
  departments,
  onAddDepartment,
  onUpdateDepartment,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'pending'>('all');
  const [selectedDeptId, setSelectedDeptId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  // Add department form state
  const [newName, setNewName] = useState('');
  const [newRooms, setNewRooms] = useState('');
  const [newCapacity, setNewCapacity] = useState('40');
  const [newHead, setNewHead] = useState('');

  // Edit department local state
  const selectedDept = useMemo(
    () => departments.find((d) => d.id === selectedDeptId) ?? null,
    [departments, selectedDeptId]
  );
  const [editRooms, setEditRooms] = useState('');
  const [editCapacity, setEditCapacity] = useState('40');
  const [editActive, setEditActive] = useState(true);

  const openDepartmentModal = (dept: Department) => {
    setSelectedDeptId(dept.id);
    setEditRooms(dept.rooms);
    setEditCapacity(String(dept.dailySlotCapacity));
    setEditActive(dept.active);
  };

  const filteredDepartments = useMemo(() => {
    return departments.filter((d) => {
      const matchesSearch =
        !search.trim() ||
        d.name.toLowerCase().includes(search.toLowerCase()) ||
        d.rooms.toLowerCase().includes(search.toLowerCase()) ||
        d.headDoctor.toLowerCase().includes(search.toLowerCase());
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && d.active) ||
        (statusFilter === 'pending' && !d.active);
      return matchesSearch && matchesStatus;
    });
  }, [departments, search, statusFilter]);

  const handleCreateDepartment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newRooms.trim()) return;
    onAddDepartment({
      name: newName.trim(),
      rooms: newRooms.trim(),
      dailySlotCapacity: Math.max(5, Number(newCapacity) || 30),
      headDoctor: newHead.trim() || 'Pending assignment',
    });
    setNewName('');
    setNewRooms('');
    setNewCapacity('40');
    setNewHead('');
    setAddOpen(false);
  };

  const handleSaveDepartment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDept) return;
    onUpdateDepartment(selectedDept.id, {
      rooms: editRooms.trim() || selectedDept.rooms,
      dailySlotCapacity: Math.max(5, Number(editCapacity) || selectedDept.dailySlotCapacity),
      active: editActive,
    });
    setSelectedDeptId(null);
  };

  return (
    <section id="adm-panel-departments" className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            Clinic departments
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            Active medical specializations and assigned clinicians at Sahyadri Care Clinic.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="self-start md:self-auto px-4 py-2 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          + Add department
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div className="relative flex-1 max-w-sm">
          <span
            className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by specialty, room, or lead clinician..."
            aria-label="Filter departments"
            className="w-full pl-9 pr-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
          />
        </div>

        <div className="flex items-center p-0.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant self-start">
          {(['all', 'active', 'pending'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded font-label text-label-md capitalize cursor-pointer transition-colors ${
                statusFilter === tab
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-xs'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {tab === 'all' ? 'All units' : tab === 'active' ? 'Active OPD' : 'Onboarding'}
            </button>
          ))}
        </div>
      </div>

      {/* Department Grid */}
      {filteredDepartments.length === 0 ? (
        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl text-center">
          <p className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            No matching clinic departments
          </p>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            Adjust your search filter or register a new medical unit.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          {filteredDepartments.map((dept) => (
            <button
              key={dept.id}
              type="button"
              onClick={() => openDepartmentModal(dept)}
              className="text-left bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_16px_rgba(26,28,26,0.04)] hover:border-light-primary dark:hover:border-dark-primary transition-colors flex flex-col justify-between gap-gutter-md cursor-pointer"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    {dept.name}
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded-full font-label text-label-sm shrink-0 ${
                      dept.active
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-warning-container text-on-warning-container'
                    }`}
                  >
                    {dept.active ? 'Active' : 'Onboarding'}
                  </span>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums mt-1">
                  {dept.verifiedDoctorsCount} verified{' '}
                  {dept.verifiedDoctorsCount === 1 ? 'doctor' : 'doctors'} · {dept.rooms}
                </p>
              </div>

              <div className="pt-3 border-t border-light-surface-container dark:border-dark-surface-container-high flex items-center justify-between text-body-md">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant truncate pr-2">
                  Lead: {dept.headDoctor}
                </span>
                <span className="font-mono text-label-md text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                  {dept.dailySlotCapacity} slots/d
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Department Details & Capacity Edit Modal */}
      {selectedDept && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dept-detail-title"
          onClick={() => setSelectedDeptId(null)}
        >
          <form
            onSubmit={handleSaveDepartment}
            className="w-full max-w-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
              <div>
                <h2
                  id="dept-detail-title"
                  className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface"
                >
                  {selectedDept.name}
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {selectedDept.verifiedDoctorsCount} verified clinicians assigned
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDeptId(null)}
                className="w-9 h-9 rounded-md flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="p-gutter-lg flex flex-col gap-gutter-md">
              <div className="grid grid-cols-2 gap-gutter-md">
                <div>
                  <label className="block font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                    Room allocation
                  </label>
                  <input
                    type="text"
                    value={editRooms}
                    onChange={(e) => setEditRooms(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
                  />
                </div>
                <div>
                  <label className="block font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                    Daily OPD slot capacity
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={500}
                    value={editCapacity}
                    onChange={(e) => setEditCapacity(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-light-primary"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Accepting OPD appointments
                </span>
                <input
                  type="checkbox"
                  checked={editActive}
                  onChange={(e) => setEditActive(e.target.checked)}
                  className="h-4 w-4 accent-light-primary"
                />
              </label>

              <div>
                <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">
                  Assigned clinicians
                </p>
                {selectedDept.leadClinicians.length === 0 ? (
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant p-3 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container">
                    No verified clinicians assigned yet. Approve pending candidates in Overview &amp; verification.
                  </p>
                ) : (
                  <div className="flex flex-col divide-y divide-light-surface-container dark:divide-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant rounded-md">
                    {selectedDept.leadClinicians.map((doc) => (
                      <div key={doc.id} className="px-3 py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                            {doc.name}
                          </p>
                          <p className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {doc.id} · {doc.mmcReg}
                          </p>
                        </div>
                        <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {doc.shift}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-gutter-lg py-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container border-t border-light-outline-variant dark:border-dark-outline-variant flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedDeptId(null)}
                className="px-3.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-light-primary-container cursor-pointer"
              >
                Save allocation
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Department Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-dept-title"
          onClick={() => setAddOpen(false)}
        >
          <form
            onSubmit={handleCreateDepartment}
            className="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
              <h2
                id="add-dept-title"
                className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface"
              >
                Register new department
              </h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="w-9 h-9 rounded-md flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="p-gutter-lg flex flex-col gap-gutter-md">
              <div>
                <label className="block font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                  Specialization name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Ophthalmology"
                  className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-gutter-md">
                <div>
                  <label className="block font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                    Room allocation
                  </label>
                  <input
                    type="text"
                    required
                    value={newRooms}
                    onChange={(e) => setNewRooms(e.target.value)}
                    placeholder="Room 115"
                    className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
                  />
                </div>
                <div>
                  <label className="block font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                    Daily OPD slots
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={500}
                    value={newCapacity}
                    onChange={(e) => setNewCapacity(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-light-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                  Lead clinician (optional)
                </label>
                <input
                  type="text"
                  value={newHead}
                  onChange={(e) => setNewHead(e.target.value)}
                  placeholder="Pending assignment"
                  className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
                />
              </div>
            </div>

            <div className="px-gutter-lg py-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container border-t border-light-outline-variant dark:border-dark-outline-variant flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="px-3.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-light-primary-container cursor-pointer"
              >
                Create department
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
