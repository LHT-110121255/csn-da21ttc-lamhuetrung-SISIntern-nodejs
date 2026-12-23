# SISIntern — Hệ thống Quản lý Thực tập Sinh viên tích hợp GIS

**SISIntern** (Student Internship System with GIS) là nền tảng web quản lý toàn trình quy trình thực tập sinh viên (End-to-End Internship Workflow) dành cho Khoa Công nghệ Thông tin — Trường Đại học Trà Vinh (TVU), tích hợp **bản đồ số OpenLayers (GIS)** và **bảng điều khiển phân tích dữ liệu ECharts**.

---

## Điểm nổi bật (Key Highlights)

- **Clean Layered Architecture (Backend):** Xây dựng trên **Express + TypeScript + Prisma ORM + Zod + PostgreSQL**, tổ chức chặt chẽ theo kiến trúc phân tầng (`Routes -> Middlewares -> Controllers -> Services -> Repositories`) với validation tập trung và chuẩn hóa response `{ success, data, message, meta }`.
- **4-Role RBAC & 1-Click Demo Login:** Phân quyền chi tiết theo 4 vai trò (`ADMIN`, `LECTURER`, `COMPANY`, `STUDENT`) sử dụng **JWT Access/Refresh Token** và `bcrypt`. Trang đăng nhập tích hợp sẵn **4 nút Demo Login 1-click** giúp trải nghiệm nhanh từng vai trò.
- **OpenLayers GIS Module:**
  - Bản đồ tương tác định tâm tại Đại học Trà Vinh (`106.3465, 9.9235`), hỗ trợ chuyển đổi nền bản đồ (OSM / Carto).
  - **Marker Clustering** tối ưu hiệu năng hiển thị hơn 20+ doanh nghiệp CNTT tại Trà Vinh, Cần Thơ và TP.HCM với bộ nhớ đệm style (`Style` cache).
  - **Spatial Radius Filter:** Khoanh vùng tìm kiếm doanh nghiệp theo bán kính (`5km`, `20km`, `50km`, `150km`) quanh trường hoặc bất kỳ điểm nào người dùng chọn trên bản đồ.
  - **Student Distribution Heatmap:** Lớp bản đồ nhiệt phân bố sinh viên thực tập, bật/tắt linh hoạt.
  - Bộ lọc thuộc tính theo tỉnh/thành, kỹ năng yêu cầu, vị trí còn chỉ tiêu và popup ứng tuyển nhanh.
- **ECharts Analytics Dashboard:** Hệ thống biểu đồ trực quan (KPI Cards, Placement Status Donut, Students & Companies by Province Bar, Top Required Skills Horizontal Bar, Weekly Report Trend Line) với vòng đời quản lý instance chuẩn (`ResizeObserver`, `dispose()`).
- **End-to-End Internship Workflow:** Quản lý Đợt thực tập -> Đăng tuyển vị trí -> Sinh viên ứng tuyển (CV/Link) -> Doanh nghiệp duyệt -> Khoa xác nhận & phân công Giảng viên -> Báo cáo tuần -> Báo cáo cuối kỳ -> Chấm điểm & Đánh giá tổng hợp -> Xuất báo cáo CSV/Excel.

---

## Kiến trúc hệ thống (System Architecture)

```mermaid
flowchart LR
    subgraph Client ["Frontend (React 18 + Vite + TS + Tailwind)"]
        UI["Role-Based SPA\n(Admin / Lecturer / Company / Student)"]
        GIS["OpenLayers GIS\n(Cluster, Radius, Heatmap)"]
        Charts["ECharts Analytics\n(KPI & Trends)"]
        API["Axios Client\n(JWT Interceptor)"]
    end

    subgraph Server ["Backend (Express + TypeScript)"]
        Routes["REST API Routes (/api/*)"]
        MW["Middlewares\n(JWT Auth, RBAC, Zod Validate)"]
        Ctrl["Controllers"]
        Svc["Services (Business Logic)"]
        Repo["Repositories (Prisma Client)"]
    end

    subgraph Data ["Data & Storage"]
        PG[("PostgreSQL 16\n(Prisma ORM)")]
        Files["Uploads\n(Local / Supabase Storage)"]
    end

    UI --> API
    GIS --> API
    Charts --> API
    API -->|HTTPS / JSON| Routes
    Routes --> MW --> Ctrl --> Svc --> Repo
    Repo --> PG
    Svc --> Files
```

---

## Tài khoản Demo (Demo Accounts)

Dữ liệu mẫu (`prisma/seed.ts`) tạo sẵn 4 tài khoản đại diện cho 4 vai trò (hoặc dùng nút **Demo Login 1-click** ngay trên màn hình đăng nhập):

| Vai trò (Role) | Email | Mật khẩu | Mô tả quyền hạn |
| :--- | :--- | :--- | :--- |
| **Admin Khoa** (`ADMIN`) | `admin@tvu.edu.vn` | `Password123!` | Quản lý đợt thực tập, xác nhận hồ sơ, phân công giảng viên, quản lý doanh nghiệp/sinh viên, đăng thông báo, xuất báo cáo. |
| **Giảng viên** (`LECTURER`) | `gv.nguyen@tvu.edu.vn` | `Password123!` | Xem danh sách sinh viên phụ trách, duyệt báo cáo tuần/cuối kỳ, chấm điểm học thuật. |
| **Doanh nghiệp** (`COMPANY`) | `hr.fpt@company.vn` | `Password123!` | Đăng tuyển vị trí thực tập, duyệt/từ chối hồ sơ ứng tuyển, quản lý mentor, nhận xét báo cáo tuần & chấm điểm doanh nghiệp. |
| **Sinh viên** (`STUDENT`) | `sv.110121255@st.tvu.edu.vn` | `Password123!` | Tìm kiếm doanh nghiệp trên bản đồ GIS, ứng tuyển vị trí, theo dõi tiến trình, nộp báo cáo tuần/cuối kỳ & xem kết quả đánh giá. |

---

## Hướng dẫn cài đặt & Chạy nhanh (Quick Start)

### Cách 1: Chạy bằng Docker Compose (Khuyên dùng)

Yêu cầu: [Docker](https://www.docker.com/) & Docker Compose.

```bash
# 1. Sao chép file cấu hình môi trường
cp .env.example .env

# 2. Khởi chạy toàn bộ stack (PostgreSQL + Backend + Frontend)
docker compose up -d --build

# 3. Khởi tạo schema & nạp dữ liệu mẫu (chỉ chạy lần đầu)
docker compose exec backend npx prisma db push
docker compose exec backend npx prisma db seed
```

Sau khi khởi chạy thành công:
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:3001/api

---

### Cách 2: Chạy môi trường phát triển cục bộ (Local Development)

Yêu cầu: **Node.js >= 20**, **PostgreSQL 16** (hoặc dùng container Postgres từ Docker).

#### 1. Cấu hình biến môi trường
```bash
cp .env.example backend/.env
# Chỉnh sửa DATABASE_URL trong backend/.env trỏ tới PostgreSQL cục bộ của bạn
```

#### 2. Khởi chạy Backend
```bash
cd backend
npm install
npx prisma generate
npx prisma db push
npx prisma db seed
npm run dev
```
Backend chạy tại `http://localhost:3001`.

#### 3. Khởi chạy Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend chạy tại `http://localhost:5173`.

---

## Hướng dẫn Deploy miễn phí (Free-tier Cloud Deploy)

Bạn có thể triển khai toàn bộ hệ thống lên môi trường Production hoàn toàn miễn phí với combo **Neon/Supabase + Render + Vercel**:

1. **Database — [Neon](https://neon.tech/) hoặc [Supabase](https://supabase.com/) (PostgreSQL Free Tier):**
   - Tạo project PostgreSQL mới và sao chép chuỗi kết nối `DATABASE_URL` (có `?sslmode=require`).
   - Từ máy local, chạy `npx prisma db push` và `npx prisma db seed` với `DATABASE_URL` vừa tạo để khởi tạo bảng và dữ liệu demo.
2. **Backend — [Render](https://render.com/) (Web Service Free Tier):**
   - Kết nối repository GitHub, chọn **Root Directory:** `backend`.
   - **Build Command:** `npm install && npx prisma generate && npm run build`
   - **Start Command:** `npm run start`
   - Thêm các biến môi trường: `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGIN` (URL Vercel của frontend), `NODE_ENV=production`.
3. **Frontend — [Vercel](https://vercel.com/) (Hobby Free Tier):**
   - Import repository GitHub, chọn **Root Directory:** `frontend`.
   - Framework Preset: **Vite**.
   - Thêm biến môi trường: `VITE_API_URL=https://<your-render-service>.onrender.com/api`.
   - Deploy và kiểm tra lại `CORS_ORIGIN` ở Render khớp với domain Vercel.

---

## Cấu trúc thư mục (Repository Structure)

```text
.
├── backend/                # Express + TypeScript + Prisma + Zod REST API
│   ├── prisma/             # schema.prisma & seed.ts
│   ├── src/                # Layered Architecture (routes, controllers, services, repositories)
│   └── Dockerfile
├── frontend/               # React 18 + Vite + TypeScript + Tailwind CSS SPA
│   ├── src/
│   │   ├── features/gis/       # OpenLayers GIS (Clustering, Radius Filter, Heatmap)
│   │   └── features/analytics/ # ECharts Analytics Dashboard
│   └── Dockerfile
├── docs/                   # Tài liệu đồ án / báo cáo chuyên ngành (110121255_CSN)
├── docker-compose.yml      # PostgreSQL + Backend + Frontend orchestration
├── .env.example            # Mẫu biến môi trường
└── README.md
```
