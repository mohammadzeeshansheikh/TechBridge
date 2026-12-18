# TechBridge Spring Boot 4.0.10 + MySQL Backend

Structured Maven project matching your **Spring Boot 4.0.10**, **Java 21**, **Lombok**, **JJWT 0.13.0**, **Razorpay Java SDK**, **Spring Mail**, **Spring Data JPA**, and **MySQL** `pom.xml` setup—ready to open in **Eclipse IDE**.

## 1. File Structure (`spring-boot-backend/`)

```
spring-boot-backend/
├── pom.xml
└── src/main/
    ├── java/com/techbridge/directory/
    │   ├── TechBridgeApplication.java          # Main entry point
    │   ├── config/DataSeeder.java              # Initial categories, sample users/consultants, projects, banners
    │   ├── controller/
    │   │   ├── MetaController.java             # GET /api/meta
    │   │   ├── AuthController.java             # /api/auth/* (Register, Login, Admin Claim/Login, Sample Switch)
    │   │   ├── DirectoryController.java        # /api/showcase, /api/consultants, /api/consultant/profile, reviews
    │   │   ├── WorkflowController.java         # /api/projects, /api/matching/run, /api/leads, /api/bookings, /api/chat, /api/payments, /api/contact, /api/ai/chat
    │   │   └── AdminController.java            # /api/admin/* (CRUD + Step 3 Approval + Renewals)
    │   ├── exception/GlobalExceptionHandler.java
    │   ├── model/                              # 10 Lombok @Entity classes
    │   ├── repository/                         # 10 JpaRepository interfaces
    │   ├── security/
    │   │   ├── JwtService.java                 # JJWT 0.13.0 HS256 token service
    │   │   ├── JwtAuthFilter.java              # Bearer JWT filter
    │   │   └── SecurityConfig.java             # Stateless CORS + RBAC rules
    │   └── service/BusinessRulesService.java   # Tier ranking, Razorpay/Stripe routing, Mail, DTO mappers
    └── resources/
        ├── application.properties              # MySQL, JPA, CORS, Mail, Razorpay & JWT properties
        └── schema.sql                          # Reference MySQL schema
```

## 2. Import & Run in Eclipse IDE

1. Open **Eclipse IDE** (ensure **Java 21** + **Lombok** Eclipse plugin if needed—`maven-compiler-plugin` already configures Lombok `annotationProcessorPaths`).
2. Click **File → Import… → Maven → Existing Maven Projects → Next**.
3. Browse to the `spring-boot-backend` folder, confirm `pom.xml` is selected, and click **Finish**.
4. Right-click the project → **Maven → Update Project…** if Eclipse hasn't finished indexing dependencies.
5. Start **MySQL Server** on port `3306`.
6. Right-click `TechBridgeApplication.java` → **Run As → Run Configurations… → Environment** and set:
   - `MYSQL_USER` = your MySQL username (default `root`)
   - `MYSQL_PASSWORD` = your MySQL password
   - `MYSQL_DB` = `techbridge_db` (created automatically on startup)
   - `JWT_SECRET` = a 32+ character secret string
   - `ADMIN_PASSCODE` = optional admin passcode (or leave empty to claim once in the UI)
   - Optional: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `MAIL_HOST`, `MAIL_USERNAME`, `MAIL_PASSWORD`
7. Click **Run** — Spring Boot starts on **`http://localhost:8080`**.

## 3. Connect React Frontend to Spring Boot Backend

1. In the root project directory, copy `.env.example` to `.env` and set:
   ```env
   VITE_API_BASE_URL="http://localhost:8080/api"
   ```
2. Install frontend packages if needed:
   ```bash
   npm install
   ```
3. Start the Vite React frontend:
   ```bash
   npm run dev
   ```
4. Open **`http://localhost:3000`**. Vite proxies `/api` to `http://localhost:8080` (or Axios calls `VITE_API_BASE_URL` directly), and `SecurityConfig.java` allows CORS from `http://localhost:3000` and `http://localhost:5173`.
