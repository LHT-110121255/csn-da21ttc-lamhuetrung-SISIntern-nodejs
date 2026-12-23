import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Lock, Pencil, Plus, Trash2, Unlock } from 'lucide-react';
import { toast } from 'sonner';
import { api, getErrorMessage } from '@/lib/api';
import { formatDate, getRoleLabel } from '@/lib/utils';
import type { ApiResponse, Role, User } from '@/types';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input, Label, Select } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, LoadingState, PageHeader } from '@/components/ui/States';

const ROLES: Role[] = ['ADMIN', 'LECTURER', 'COMPANY', 'STUDENT'];

export function AdminUsersPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [createOpen, setCreateOpen] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [resetUser, setResetUser] = useState<User | null>(null);

  // Create form
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('Password123!');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<Role>('STUDENT');

  // Edit form
  const [editFullName, setEditFullName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editRole, setEditRole] = useState<Role>('STUDENT');
  const [editActive, setEditActive] = useState(true);

  // Reset password
  const [newPassword, setNewPassword] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', search, roleFilter, activeFilter, page, limit],
    queryFn: async () => {
      const res = await api.get<ApiResponse<User[]>>('/users', {
        params: {
          search: search.trim() || undefined,
          role: roleFilter || undefined,
          isActive: activeFilter || undefined,
          page,
          limit,
        },
      });
      return res.data;
    },
  });

  const users = data?.data ?? [];
  const total = data?.meta?.total ?? users.length;

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/users', {
        email: email.trim(),
        password,
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        role,
      });
    },
    onSuccess: () => {
      toast.success('Đã tạo tài khoản người dùng mới');
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      setCreateOpen(false);
      setEmail('');
      setFullName('');
      setPhone('');
      setPassword('Password123!');
      setRole('STUDENT');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: async (payload: { id: string; body: Partial<User> }) => {
      await api.patch(`/users/${payload.id}`, payload.body);
    },
    onSuccess: () => {
      toast.success('Đã cập nhật thông tin người dùng');
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      setEditUser(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const resetPwdMutation = useMutation({
    mutationFn: async () => {
      if (!resetUser) return;
      await api.patch(`/users/${resetUser.id}/reset-password`, { password: newPassword });
    },
    onSuccess: () => {
      toast.success('Đã đặt lại mật khẩu');
      setResetUser(null);
      setNewPassword('');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/users/${id}`);
    },
    onSuccess: () => {
      toast.success('Đã xóa người dùng');
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const openEdit = (u: User) => {
    setEditUser(u);
    setEditFullName(u.fullName);
    setEditPhone(u.phone ?? '');
    setEditRole(u.role);
    setEditActive(u.isActive);
  };

  return (
    <div>
      <PageHeader
        title="Quản lý Người dùng"
        description="Tạo tài khoản, phân vai trò, khóa/mở khóa và đặt lại mật khẩu người dùng."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> Thêm người dùng
          </Button>
        }
      />

      <ListToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Tìm theo họ tên, email, số điện thoại..."
        hasActiveFilters={Boolean(search || roleFilter || activeFilter)}
        onReset={() => {
          setSearch('');
          setRoleFilter('');
          setActiveFilter('');
          setPage(1);
        }}
      >
        <Select
          className="sm:w-44"
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả vai trò</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {getRoleLabel(r)}
            </option>
          ))}
        </Select>
        <Select
          className="sm:w-40"
          value={activeFilter}
          onChange={(e) => {
            setActiveFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả trạng thái</option>
          <option value="true">Đang hoạt động</option>
          <option value="false">Đã khóa</option>
        </Select>
      </ListToolbar>

      {isLoading ? (
        <LoadingState />
      ) : !users.length ? (
        <EmptyState title="Không tìm thấy người dùng nào" />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-[#DBEAFE] text-left text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Họ và tên</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Vai trò</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Ngày tạo</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#1E3A8A]">{u.fullName}</p>
                      {u.phone && <p className="text-xs font-mono text-slate-500">{u.phone}</p>}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">{u.email}</td>
                    <td className="px-4 py-3">
                      <Badge variant="primary">{getRoleLabel(u.role)}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.isActive ? 'success' : 'danger'}>
                        {u.isActive ? 'Hoạt động' : 'Đã khóa'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {formatDate(u.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(u)} title="Chỉnh sửa">
                          <Pencil className="h-3.5 w-3.5 text-slate-600" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            updateMutation.mutate({ id: u.id, body: { isActive: !u.isActive } })
                          }
                          title={u.isActive ? 'Khóa tài khoản' : 'Mở khóa'}
                        >
                          {u.isActive ? (
                            <Lock className="h-3.5 w-3.5 text-amber-600" />
                          ) : (
                            <Unlock className="h-3.5 w-3.5 text-emerald-600" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setResetUser(u)}
                          title="Đặt lại mật khẩu"
                        >
                          <KeyRound className="h-3.5 w-3.5 text-[#1E40AF]" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteMutation.mutate(u.id)}
                          title="Xóa người dùng"
                        >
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
            total={total}
            onPageChange={setPage}
            onLimitChange={setLimit}
          />
        </Card>
      )}

      {/* Create User Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Thêm người dùng mới">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <Label>Họ và tên</Label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div>
            <Label>Email</Label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Mật khẩu</Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <div>
              <Label>Vai trò</Label>
              <Select value={role} onChange={(e) => setRole(e.target.value as Role)}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {getRoleLabel(r)}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <Label>Số điện thoại (tùy chọn)</Label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Hủy</Button>
            <Button type="submit" disabled={createMutation.isPending}>Tạo tài khoản</Button>
          </div>
        </form>
      </Modal>

      {/* Edit User Modal */}
      <Modal open={Boolean(editUser)} onClose={() => setEditUser(null)} title="Chỉnh sửa người dùng">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!editUser) return;
            updateMutation.mutate({
              id: editUser.id,
              body: {
                fullName: editFullName.trim(),
                phone: editPhone.trim() || null,
                role: editRole,
                isActive: editActive,
              },
            });
          }}
          className="space-y-4"
        >
          <div>
            <Label>Họ và tên</Label>
            <Input value={editFullName} onChange={(e) => setEditFullName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Số điện thoại</Label>
              <Input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} />
            </div>
            <div>
              <Label>Vai trò</Label>
              <Select value={editRole} onChange={(e) => setEditRole(e.target.value as Role)}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {getRoleLabel(r)}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={editActive}
              onChange={(e) => setEditActive(e.target.checked)}
            />
            Tài khoản đang hoạt động
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditUser(null)}>Hủy</Button>
            <Button type="submit" disabled={updateMutation.isPending}>Lưu thay đổi</Button>
          </div>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        open={Boolean(resetUser)}
        onClose={() => setResetUser(null)}
        title="Đặt lại mật khẩu"
        description={resetUser?.email}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            resetPwdMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <Label>Mật khẩu mới (tối thiểu 6 ký tự)</Label>
            <Input
              type="password"
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResetUser(null)}>Hủy</Button>
            <Button type="submit" disabled={resetPwdMutation.isPending}>Xác nhận</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
