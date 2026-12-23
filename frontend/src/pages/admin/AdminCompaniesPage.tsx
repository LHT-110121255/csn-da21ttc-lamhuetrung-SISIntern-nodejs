import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Building2, CheckCircle2, Globe, MapPin } from 'lucide-react';
import { api } from '@/lib/api';
import type { ApiResponse, Company } from '@/types';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/FormControls';
import { ListToolbar } from '@/components/ui/ListToolbar';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, LoadingState, PageHeader } from '@/components/ui/States';

export function AdminCompaniesPage() {
  const [search, setSearch] = useState('');
  const [provinceFilter, setProvinceFilter] = useState('');
  const [verifiedFilter, setVerifiedFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const { data: companies, isLoading } = useQuery({
    queryKey: ['companies'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Company[]>>('/companies');
      return res.data.data;
    },
  });

  const provinces = useMemo(
    () => Array.from(new Set((companies ?? []).map((c) => c.province))).sort(),
    [companies]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (companies ?? []).filter((c) => {
      if (provinceFilter && c.province !== provinceFilter) return false;
      if (verifiedFilter === 'true' && !c.isVerified) return false;
      if (verifiedFilter === 'false' && c.isVerified) return false;
      if (q) {
        const hay = [c.name, c.companyCode, c.address, c.province]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [companies, search, provinceFilter, verifiedFilter]);

  const paginated = useMemo(
    () => filtered.slice((page - 1) * limit, page * limit),
    [filtered, page, limit]
  );

  return (
    <div>
      <PageHeader
        title="Doanh nghiệp Đối tác"
        description="Danh sách mạng lưới doanh nghiệp CNTT tiếp nhận sinh viên thực tập."
      />

      <ListToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Tìm theo tên doanh nghiệp, mã, địa chỉ..."
        hasActiveFilters={Boolean(search || provinceFilter || verifiedFilter)}
        onReset={() => {
          setSearch('');
          setProvinceFilter('');
          setVerifiedFilter('');
          setPage(1);
        }}
      >
        <Select
          className="sm:w-44"
          value={provinceFilter}
          onChange={(e) => {
            setProvinceFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả tỉnh / TP</option>
          {provinces.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </Select>
        <Select
          className="sm:w-40"
          value={verifiedFilter}
          onChange={(e) => {
            setVerifiedFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả xác thực</option>
          <option value="true">Đã xác thực</option>
          <option value="false">Chờ duyệt</option>
        </Select>
      </ListToolbar>

      {isLoading ? (
        <LoadingState />
      ) : !filtered.length ? (
        <EmptyState title="Không tìm thấy doanh nghiệp nào" />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-[#DBEAFE] text-left text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Doanh nghiệp</th>
                  <th className="px-4 py-3">Tỉnh / TP</th>
                  <th className="px-4 py-3">Tọa độ GIS</th>
                  <th className="px-4 py-3">Xác thực</th>
                  <th className="px-4 py-3">Website</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#1E3A8A] flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        {c.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">{c.address}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-xs text-slate-700">
                        <MapPin className="h-3 w-3 text-[#3B82F6]" />
                        {c.province}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {c.latitude.toFixed(4)}, {c.longitude.toFixed(4)}
                    </td>
                    <td className="px-4 py-3">
                      {c.isVerified ? (
                        <Badge variant="success" className="gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Đã xác thực
                        </Badge>
                      ) : (
                        <Badge variant="warning">Chờ duyệt</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {c.website ? (
                        <a
                          href={c.website}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[#1E40AF] hover:underline"
                        >
                          <Globe className="h-3 w-3" /> Website
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
          <Pagination
            page={page}
            limit={limit}
            total={filtered.length}
            onPageChange={setPage}
            onLimitChange={setLimit}
          />
        </Card>
      )}
    </div>
  );
}
