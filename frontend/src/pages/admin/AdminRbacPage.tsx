import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Layers, Pencil, Plus, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api, getErrorMessage } from '@/lib/api';
import { getRoleLabel } from '@/lib/utils';
import type { ApiResponse, Permission, RbacMatrix, Role } from '@/types';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input, Label, Select } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, LoadingState, PageHeader } from '@/components/ui/States';

const ROLES: Role[] = ['ADMIN', 'LECTURER', 'COMPANY', 'STUDENT'];

export function AdminRbacPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<'matrix' | 'permissions'>('matrix');

  // Matrix state
  const [localAssignments, setLocalAssignments] = useState<Record<Role, Set<string>>>({
    ADMIN: new Set(),
    LECTURER: new Set(),
    COMPANY: new Set(),
    STUDENT: new Set(),
  });

  // Permissions tab state
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Permission | null>(null);
  const [modName, setModName] = useState('');
  const [actionName, setActionName] = useState('');
  const [permName, setPermName] = useState('');
  const [permDesc, setPermDesc] = useState('');

  const { data: matrix, isLoading: loadingMatrix } = useQuery({
    queryKey: ['rbac-matrix'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<RbacMatrix>>('/rbac/roles/matrix');
      return res.data.data;
    },
  });

  useEffect(() => {
    if (!matrix) return;
    setLocalAssignments({
      ADMIN: new Set(matrix.assignments.ADMIN ?? []),
      LECTURER: new Set(matrix.assignments.LECTURER ?? []),
      COMPANY: new Set(matrix.assignments.COMPANY ?? []),
      STUDENT: new Set(matrix.assignments.STUDENT ?? []),
    });
  }, [matrix]);

  const { data: permsRes, isLoading: loadingPerms } = useQuery({
    queryKey: ['rbac-permissions', search, moduleFilter, page, limit],
    enabled: tab === 'permissions',
    queryFn: async () => {
      const res = await api.get<ApiResponse<Permission[]>>('/rbac/permissions', {
        params: {
          search: search.trim() || undefined,
          module: moduleFilter || undefined,
          page,
          limit,
        },
      });
      return res.data;
    },
  });

  const groupedByModule = useMemo(() => {
    const map = new Map<string, Permission[]>();
    for (const p of matrix?.permissions ?? []) {
      const arr = map.get(p.module) ?? [];
      arr.push(p);
      map.set(p.module, arr);
    }
    return Array.from(map.entries());
  }, [matrix]);

  const allModules = useMemo(
    () => Array.from(new Set((matrix?.permissions ?? []).map((p) => p.module))).sort(),
    [matrix]
  );

  const togglePerm = (role: Role, permId: string) => {
    setLocalAssignments((prev) => {
      const next = new Set(prev[role]);
      if (next.has(permId)) next.delete(permId);
      else next.add(permId);
      return { ...prev, [role]: next };
    });
  };

  const saveRoleMutation = useMutation({
    mutationFn: async (role: Role) => {
      await api.put(`/rbac/roles/${role}/permissions`, {
        permissionIds: Array.from(localAssignments[role]),
      });
    },
    onSuccess: (_, role) => {
      toast.success(`Đã lưu phân quyền cho vai trò ${getRoleLabel(role)}`);
      qc.invalidateQueries({ queryKey: ['rbac-matrix'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const savePermMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        module: modName.trim().toLowerCase(),
        action: actionName.trim().toLowerCase(),
        name: permName.trim(),
        description: permDesc.trim() || undefined,
      };
      if (editing) {
        await api.patch(`/rbac/permissions/${editing.id}`, payload);
      } else {
        await api.post('/rbac/permissions', payload);
      }
    },
    onSuccess: () => {
      toast.success(editing ? 'Đã cập nhật quyền' : 'Đã tạo quyền mới');
      qc.invalidateQueries({ queryKey: ['rbac-permissions'] });
      qc.invalidateQueries({ queryKey: ['rbac-matrix'] });
      setModalOpen(false);
      setEditing(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deletePermMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/rbac/permissions/${id}`);
    },
    onSuccess: () => {
      toast.success('Đã xóa quyền');
      qc.invalidateQueries({ queryKey: ['rbac-permissions'] });
      qc.invalidateQueries({ queryKey: ['rbac-matrix'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const openCreateModal = () => {
    setEditing(null);
    setModName('');
    setActionName('');
    setPermName('');
    setPermDesc('');
    setModalOpen(true);
  };

  const openEditModal = (p: Permission) => {
    setEditing(p);
    setModName(p.module);
    setActionName(p.action);
    setPermName(p.name);
    setPermDesc(p.description ?? '');
    setModalOpen(true);
  };

  const perms = permsRes?.data ?? [];
  const totalPerms = permsRes?.meta?.total ?? perms.length;

  return (
    <div>
      <PageHeader
        title="Phân quyền Động (RBAC)"
        description="Cấu hình ma trận quyền theo vai trò và quản lý danh mục Module / Action."
        actions={
          tab === 'permissions' && (
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" /> Thêm quyền (Module/Action)
            </Button>
          )
        }
      />

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#DBEAFE] mb-5">
        <button
          type="button"
          onClick={() => setTab('matrix')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            tab === 'matrix'
              ? 'border-[#1E40AF] text-[#1E40AF]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShieldCheck className="h-4 w-4" /> Ma trận Phân quyền động
        </button>
        <button
          type="button"
          onClick={() => setTab('permissions')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            tab === 'permissions'
              ? 'border-[#1E40AF] text-[#1E40AF]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Layers className="h-4 w-4" /> Quản lý Module / Action
        </button>
      </div>

      {tab === 'matrix' ? (
        loadingMatrix ? (
          <LoadingState />
        ) : !groupedByModule.length ? (
          <EmptyState title="Chưa có dữ liệu phân quyền" />
        ) : (
          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-[#DBEAFE] text-left text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3 min-w-[220px]">Module / Hành động</th>
                    {ROLES.map((r) => (
                      <th key={r} className="px-4 py-3 text-center min-w-[130px]">
                        <div className="flex flex-col items-center gap-1.5">
                          <span className="text-[#1E3A8A]">{getRoleLabel(r)}</span>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-[11px]"
                            disabled={saveRoleMutation.isPending}
                            onClick={() => saveRoleMutation.mutate(r)}
                          >
                            <Save className="h-3 w-3" /> Lưu
                          </Button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {groupedByModule.map(([mod, items]) => (
                    <>
                      <tr key={`mod-${mod}`} className="bg-[#E9EEF6]/60">
                        <td colSpan={5} className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#1E3A8A] font-mono">
                          {mod}
                        </td>
                      </tr>
                      {items.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/80">
                          <td className="px-4 py-2.5">
                            <p className="font-medium text-slate-900">{p.name}</p>
                            <p className="text-xs font-mono text-slate-400">{p.code}</p>
                          </td>
                          {ROLES.map((r) => (
                            <td key={r} className="px-4 py-2.5 text-center">
                              <input
                                type="checkbox"
                                className="h-4 w-4 rounded border-slate-300 text-[#1E40AF] focus:ring-[#1E40AF] cursor-pointer"
                                checked={localAssignments[r]?.has(p.id) ?? false}
                                onChange={() => togglePerm(r, p.id)}
                                aria-label={`${r} ${p.code}`}
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )
      ) : (
        <>
          <ListToolbar
            search={search}
            onSearchChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            searchPlaceholder="Tìm theo mã quyền, tên, module..."
            hasActiveFilters={Boolean(search || moduleFilter)}
            onReset={() => {
              setSearch('');
              setModuleFilter('');
              setPage(1);
            }}
          >
            <Select
              className="sm:w-48"
              value={moduleFilter}
              onChange={(e) => {
                setModuleFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Tất cả Module</option>
              {allModules.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </ListToolbar>

          {loadingPerms ? (
            <LoadingState />
          ) : !perms.length ? (
            <EmptyState title="Không có quyền nào khớp bộ lọc" />
          ) : (
            <Card>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-[#DBEAFE] text-left text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Mã quyền</th>
                      <th className="px-4 py-3">Module</th>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Tên hiển thị</th>
                      <th className="px-4 py-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {perms.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-[#1E40AF]">
                          {p.code}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="default" className="font-mono">{p.module}</Badge>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-700">{p.action}</td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900">{p.name}</p>
                          {p.description && <p className="text-xs text-slate-500">{p.description}</p>}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-1">
                            <Button variant="ghost" size="icon" onClick={() => openEditModal(p)}>
                              <Pencil className="h-3.5 w-3.5 text-slate-600" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => deletePermMutation.mutate(p.id)}>
                              <Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
              <Pagination
                page={page}
                limit={limit}
                total={totalPerms}
                onPageChange={setPage}
                onLimitChange={setLimit}
              />
            </Card>
          )}
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Chỉnh sửa Quyền' : 'Thêm Quyền (Module / Action)'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            savePermMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Module</Label>
              <Input
                value={modName}
                onChange={(e) => setModName(e.target.value)}
                placeholder="VD: users, periods"
                required
              />
            </div>
            <div>
              <Label>Action</Label>
              <Input
                value={actionName}
                onChange={(e) => setActionName(e.target.value)}
                placeholder="VD: view, create, approve"
                required
              />
            </div>
          </div>
          <div>
            <Label>Tên hiển thị</Label>
            <Input
              value={permName}
              onChange={(e) => setPermName(e.target.value)}
              placeholder="VD: Xem danh sách người dùng"
              required
            />
          </div>
          <div>
            <Label>Mô tả (tùy chọn)</Label>
            <Input value={permDesc} onChange={(e) => setPermDesc(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Hủy</Button>
            <Button type="submit" disabled={savePermMutation.isPending}>Lưu quyền</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
