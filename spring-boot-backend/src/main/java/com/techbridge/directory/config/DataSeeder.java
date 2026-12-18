package com.techbridge.directory.config;

import com.techbridge.directory.model.*;
import com.techbridge.directory.repository.*;
import com.techbridge.directory.service.BusinessRulesService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final ConsultantRepository consultantRepository;
    private final ProjectRepository projectRepository;
    private final LeadRepository leadRepository;
    private final BookingRepository bookingRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final ReviewRepository reviewRepository;
    private final BannerRepository bannerRepository;
    private final PasswordEncoder passwordEncoder;
    private final BusinessRulesService rules;

    @Override
    public void run(String... args) {
        seedCategories();
        seedUsersAndConsultants();
        seedProjectsAndActivity();
        seedBanners();
    }

    private void seedCategories() {
        if (categoryRepository.count() > 0) return;
        List<CategoryEntity> cats = List.of(
                cat("cat_wp", "WordPress", "Plugin Development,Theme Customisation,WooCommerce"),
                cat("cat_py", "Python", "Django,FastAPI,Data Engineering"),
                cat("cat_java", "Java", "Spring Boot,Microservices,Android"),
                cat("cat_js", "JavaScript / Node.js", "React & Frontend,Express & APIs,Next.js & Full-Stack"),
                cat("cat_php", "PHP / Laravel", "Laravel APIs,Legacy Refactoring,SaaS Billing"),
                cat("cat_cloud", "Cloud / DevOps", "AWS Architecture,Kubernetes & Docker,CI/CD Automation"),
                cat("cat_mob", "Mobile", "React Native,Flutter,iOS Swift"),
                cat("cat_ai", "AI / ML", "LLM Integration,RAG Pipelines,MLOps & Evaluation")
        );
        categoryRepository.saveAll(cats);
    }

    private void seedUsersAndConsultants() {
        if (consultantRepository.count() > 0) return;

        String cliHash = passwordEncoder.encode(UUID.randomUUID().toString());
        String conHash = passwordEncoder.encode(UUID.randomUUID().toString());
        LocalDateTime now = LocalDateTime.now();

        userRepository.saveAll(List.of(
                client("usr_cli_1", "Vikas Kulkarni", "vikas@nexaledger.example.com", cliHash, "India", "Mumbai", "NexaLedger FinTech", "CLIENT_ENTERPRISE", true, "YEARLY", now.plusDays(210), now.minusDays(90)),
                client("usr_cli_2", "Claire Bennett", "claire@harborgrid.example.com", cliHash, "United States", "Chicago", "HarborGrid Logistics", "CLIENT_BUSINESS", true, "MONTHLY", now.plusDays(6), now.minusDays(60)),
                client("usr_cli_3", "Tomasz Nowak", "tomasz@veloceretail.example.com", cliHash, "Poland", "Warsaw", "Veloce Retail", "CLIENT_VERIFIED", true, "MONTHLY", now.plusDays(1), now.minusDays(40)),
                client("usr_cli_4", "Ananya Rao", "ananya@seedsprout.example.com", cliHash, "India", "Hyderabad", "SeedSprout Labs", "CLIENT_FREE", false, "MONTHLY", now.plusDays(365), now.minusDays(12)),
                conUser("usr_con_1", "Arjun Mehta", "arjun.mehta@consult.example.com", conHash, "India", "Bengaluru", now.minusDays(180)),
                conUser("usr_con_2", "Elena Vance", "elena.vance@consult.example.com", conHash, "United States", "Austin", now.minusDays(150)),
                conUser("usr_con_3", "Kenji Takahashi", "kenji.takahashi@consult.example.com", conHash, "Singapore", "Singapore", now.minusDays(95)),
                conUser("usr_con_4", "Nadia Lindqvist", "nadia.lindqvist@consult.example.com", conHash, "Germany", "Berlin", now.minusDays(80)),
                conUser("usr_con_5", "Priya Nair", "priya.nair@consult.example.com", conHash, "India", "Kochi", now.minusDays(22)),
                conUser("usr_con_6", "Marcus Thorne", "marcus.thorne@consult.example.com", conHash, "United Kingdom", "London", now.minusDays(14)),
                conUser("usr_con_7", "Rohan Deshmukh", "rohan.deshmukh@consult.example.com", conHash, "India", "Pune", now.minusDays(4)),
                conUser("usr_con_8", "Sofia Morales", "sofia.morales@consult.example.com", conHash, "Canada", "Toronto", now.minusDays(2))
        ));

        consultantRepository.saveAll(List.of(
                consultant("con_1", "usr_con_1", "Arjun Mehta", "Principal Java Architect & High-Throughput FinTech Advisor",
                        "14 years designing low-latency payment ledgers and Spring Boot microservices across Indian and European banks.",
                        "Java", "Spring Boot", "Spring Boot 4,Kafka,MySQL Sharding,Distributed Tracing,PCI-DSS", "Java,SQL,Go",
                        "Bengaluru, India", "India", "English,Hindi", "10:00-19:00", "IST (UTC+5:30)",
                        180, 95, 175, "Available Now", "EXCLUSIVE", true, 34, "YEARLY", now.plusDays(240), now.minusDays(180)),
                consultant("con_2", "usr_con_2", "Elena Vance", "Fractional CTO & Multi-Region AWS Architecture Strategist",
                        "Former VP Engineering guiding Series A-C founders through architecture audits and cloud migrations.",
                        "Cloud / DevOps", "AWS Architecture", "Fractional CTO,AWS Well-Architected,SOC2 Readiness,Team Topology", "Python,TypeScript,Terraform",
                        "Austin, United States", "United States", "English", "09:00-17:30", "CST (UTC-6)",
                        240, 130, 240, "This Week", "EXCLUSIVE", true, 29, "YEARLY", now.plusDays(190), now.minusDays(150)),
                consultant("con_3", "usr_con_3", "Kenji Takahashi", "AI Systems Engineer — Production RAG & LLM Evaluation",
                        "Helps product teams turn fragile AI prototypes into reliable production pipelines with retrieval guardrails.",
                        "AI / ML", "RAG Pipelines", "RAG Pipelines,Hybrid Vector Search,Eval Harnesses,FastAPI", "Python,TypeScript,SQL",
                        "Singapore", "Singapore", "English,Japanese", "09:30-18:30", "SGT (UTC+8)",
                        140, 75, 135, "Available Now", "PREMIUM", true, 14, "MONTHLY", now.plusDays(21), now.minusDays(95)),
                consultant("con_4", "usr_con_4", "Nadia Lindqvist", "Kubernetes Platform Consultant & CI/CD Reliability Lead",
                        "Designs self-service deployment pipelines, multi-tenant Kubernetes clusters, and disaster recovery drills.",
                        "Cloud / DevOps", "Kubernetes & Docker", "Kubernetes,Docker,GitHub Actions,Helm,Prometheus", "Go,Bash,Python",
                        "Berlin, Germany", "Germany", "English,German,Swedish", "08:30-17:00", "CET (UTC+1)",
                        115, 65, 115, "Available Now", "PREMIUM", false, 9, "MONTHLY", now.plusDays(6), now.minusDays(80)),
                consultant("con_5", "usr_con_5", "Priya Nair", "Senior Python & FastAPI Backend Consultant",
                        "Builds clean async FastAPI backends, ETL pipelines, and automated API test suites for healthcare and logistics startups.",
                        "Python", "FastAPI", "FastAPI,PostgreSQL,Celery,Data Engineering,Docker", "Python,SQL",
                        "Kochi, India", "India", "English,Hindi,Malayalam", "10:00-19:00", "IST (UTC+5:30)",
                        45, 25, 45, "Available Now", "VERIFIED", true, 4, "MONTHLY", now.plusDays(18), now.minusDays(22)),
                consultant("con_6", "usr_con_6", "Marcus Thorne", "React Architecture & Design-System Consultant",
                        "Specializes in rescuing slow React codebases, simplifying state management, and establishing Tailwind component libraries.",
                        "JavaScript / Node.js", "React & Frontend", "React 19,TypeScript,Vite,Accessibility,Core Web Vitals", "JavaScript,TypeScript",
                        "London, United Kingdom", "United Kingdom", "English", "09:00-17:30", "GMT (UTC+0)",
                        85, 45, 85, "This Week", "VERIFIED", false, 2, "MONTHLY", now.plusDays(1), now.minusDays(14)),
                consultant("con_7", "usr_con_7", "Rohan Deshmukh", "WordPress & WooCommerce Custom Plugin Engineer",
                        "Builds custom WooCommerce checkout extensions, payment gateway bridges, and speed-tuned WordPress portals.",
                        "WordPress", "WooCommerce", "WooCommerce,WordPress Plugins,PHP 8,REST APIs", "PHP,JavaScript,SQL",
                        "Pune, India", "India", "English,Hindi,Marathi", "10:30-19:30", "IST (UTC+5:30)",
                        22, 15, 25, "Available Now", "STANDARD", false, 0, "MONTHLY", now.plusDays(365), now.minusDays(4)),
                consultant("con_8", "usr_con_8", "Sofia Morales", "Cross-Platform Flutter & React Native Developer",
                        "Helps early-stage founders ship clean offline-capable iOS and Android apps with shared business logic.",
                        "Mobile", "Flutter", "Flutter,React Native,Firebase,Offline Sync", "Dart,JavaScript,Swift",
                        "Toronto, Canada", "Canada", "English,Spanish", "09:00-17:00", "EST (UTC-5)",
                        65, 35, 65, "Available Now", "STANDARD", false, 0, "MONTHLY", now.plusDays(365), now.minusDays(2))
        ));
    }

    private void seedProjectsAndActivity() {
        if (projectRepository.count() > 0) return;
        LocalDateTime now = LocalDateTime.now();

        ProjectEntity p1 = new ProjectEntity();
        p1.setId("prj_1");
        p1.setClientId("usr_cli_1");
        p1.setClientName("Vikas Kulkarni");
        p1.setCompanyName("NexaLedger FinTech");
        p1.setClientPlan("CLIENT_ENTERPRISE");
        p1.setTitle("Spring Boot 4 Ledger Sharding & Audit Architecture");
        p1.setDescription("Need an experienced Java architect to review our MySQL sharding keys and double-entry ledger throughput before scaling to 50k concurrent users.");
        p1.setSubcategory("Java");
        p1.setSubSubcategory("Spring Boot");
        p1.setRequiredSkillsCsv("Spring Boot 4,MySQL Sharding,Kafka");
        p1.setBudgetBracket("100_200");
        p1.setPreferredLanguage("English");
        p1.setPreferredLocation("India");
        p1.setFeatured(true);
        p1.setAssignedConsultantId("con_1");
        p1.setAssignedConsultantName("Arjun Mehta");
        p1.setCompletionStatus("CLIENT_CONFIRMED");
        p1.setCreatedAt(now.minusDays(10));
        p1.setExpiresAt(now.plusDays(20));

        ProjectEntity p2 = new ProjectEntity();
        p2.setId("prj_2");
        p2.setClientId("usr_cli_2");
        p2.setClientName("Claire Bennett");
        p2.setCompanyName("HarborGrid Logistics");
        p2.setClientPlan("CLIENT_BUSINESS");
        p2.setTitle("AWS Multi-Account Landing Zone & SOC2 Architecture Review");
        p2.setDescription("Looking for a Fractional CTO or senior AWS architect to assess our ECS clusters and prepare handover documentation.");
        p2.setSubcategory("Cloud / DevOps");
        p2.setSubSubcategory("AWS Architecture");
        p2.setRequiredSkillsCsv("AWS Well-Architected,SOC2 Readiness,Terraform");
        p2.setBudgetBracket("200_PLUS");
        p2.setPreferredLanguage("English");
        p2.setPreferredLocation("United States");
        p2.setFeatured(true);
        p2.setCompletionStatus("OPEN");
        p2.setCreatedAt(now.minusDays(3));
        p2.setExpiresAt(now.plusDays(27));

        ProjectEntity p3 = new ProjectEntity();
        p3.setId("prj_3");
        p3.setClientId("usr_cli_3");
        p3.setClientName("Tomasz Nowak");
        p3.setCompanyName("Veloce Retail");
        p3.setClientPlan("CLIENT_VERIFIED");
        p3.setTitle("React Checkout Bundle Optimization & Core Web Vitals Fix");
        p3.setDescription("Our storefront checkout suffers from 4.2s TTI on mobile. Seeking a React specialist for a 2-week profiling sprint.");
        p3.setSubcategory("JavaScript / Node.js");
        p3.setSubSubcategory("React & Frontend");
        p3.setRequiredSkillsCsv("React 19,Core Web Vitals,Vite");
        p3.setBudgetBracket("50_100");
        p3.setPreferredLanguage("English");
        p3.setPreferredLocation("United Kingdom");
        p3.setFeatured(false);
        p3.setAssignedConsultantId("con_6");
        p3.setAssignedConsultantName("Marcus Thorne");
        p3.setCompletionStatus("CONSULTANT_DONE");
        p3.setCreatedAt(now.minusDays(7));
        p3.setExpiresAt(now.plusDays(23));

        projectRepository.saveAll(List.of(p1, p2, p3));

        LeadEntity l1 = new LeadEntity();
        l1.setId("lead_1");
        l1.setSource("GET_MATCHED");
        l1.setClientId("usr_cli_1");
        l1.setClientName("Vikas Kulkarni");
        l1.setConsultantId("con_1");
        l1.setConsultantName("Arjun Mehta");
        l1.setProjectTitle("Spring Boot 4 Ledger Sharding & Audit Architecture");
        l1.setSummary("High-throughput FinTech architecture review in India timezone.");
        l1.setMatchScore(96);
        l1.setLeadFeeUsd(0);
        l1.setUnlocked(true);
        l1.setStatus("ACCEPTED");
        l1.setCreatedAt(now.minusDays(9));

        LeadEntity l2 = new LeadEntity();
        l2.setId("lead_2");
        l2.setSource("PROJECT_POST");
        l2.setClientId("usr_cli_2");
        l2.setClientName("Claire Bennett");
        l2.setConsultantId("con_4");
        l2.setConsultantName("Nadia Lindqvist");
        l2.setProjectTitle("AWS Multi-Account Landing Zone & SOC2 Architecture Review");
        l2.setSummary("Direct project inquiry for Cloud / DevOps architecture.");
        l2.setMatchScore(84);
        l2.setLeadFeeUsd(5);
        l2.setUnlocked(false);
        l2.setStatus("NEW");
        l2.setCreatedAt(now.minusDays(2));
        leadRepository.saveAll(List.of(l1, l2));

        BookingEntity b1 = new BookingEntity();
        b1.setId("bkg_1");
        b1.setConsultantId("con_1");
        b1.setConsultantName("Arjun Mehta");
        b1.setClientId("usr_cli_1");
        b1.setClientName("Vikas Kulkarni");
        b1.setDurationMinutes(60);
        b1.setScheduledFor(now.minusDays(5).toString());
        b1.setTopic("Ledger Partitioning & Idempotency Review");
        b1.setAmountUsd(175);
        b1.setCurrency("INR");
        b1.setChargedAmount(14700);
        b1.setGateway("RAZORPAY");
        b1.setPaymentRef("pay_test_rzp_882104");
        b1.setStatus("COMPLETED");
        b1.setCreatedAt(now.minusDays(6));

        BookingEntity b2 = new BookingEntity();
        b2.setId("bkg_2");
        b2.setConsultantId("con_3");
        b2.setConsultantName("Kenji Takahashi");
        b2.setClientId("usr_cli_2");
        b2.setClientName("Claire Bennett");
        b2.setDurationMinutes(30);
        b2.setScheduledFor(now.plusDays(2).toString());
        b2.setTopic("RAG Evaluation Harness Scoping");
        b2.setAmountUsd(75);
        b2.setCurrency("USD");
        b2.setChargedAmount(75);
        b2.setGateway("STRIPE");
        b2.setPaymentRef("pi_test_stripe_319402");
        b2.setStatus("CONFIRMED");
        b2.setCreatedAt(now.minusDays(1));
        bookingRepository.saveAll(List.of(b1, b2));

        ChatMessageEntity m1 = new ChatMessageEntity();
        m1.setId("msg_1");
        m1.setConsultantId("con_1");
        m1.setClientId("usr_cli_1");
        m1.setSenderRole("CLIENT");
        m1.setSenderName("Vikas Kulkarni");
        m1.setText("Hi Arjun, we shared the MySQL shard key proposal ahead of Friday's review.");
        m1.setCreatedAt(now.minusDays(4));

        ChatMessageEntity m2 = new ChatMessageEntity();
        m2.setId("msg_2");
        m2.setConsultantId("con_1");
        m2.setClientId("usr_cli_1");
        m2.setSenderRole("CONSULTANT");
        m2.setSenderName("Arjun Mehta");
        m2.setText("Received. I annotated two hot-partition edge cases and uploaded the handover checklist.");
        m2.setCreatedAt(now.minusDays(4));
        chatMessageRepository.saveAll(List.of(m1, m2));

        ReviewEntity rev = new ReviewEntity();
        rev.setId("rev_1");
        rev.setConsultantId("con_1");
        rev.setClientId("usr_cli_1");
        rev.setClientName("Vikas Kulkarni (NexaLedger FinTech)");
        rev.setRating(5);
        rev.setComment("Caught a critical deadlock pattern in our settlement queue during the 60-minute review and delivered a clean migration checklist.");
        rev.setVerifiedVia("BOOKING");
        rev.setCreatedAt(now.minusDays(4));
        reviewRepository.save(rev);
    }

    private void seedBanners() {
        if (bannerRepository.count() > 0) return;
        BannerEntity b1 = new BannerEntity();
        b1.setId("ban_1");
        b1.setSlot("HOMEPAGE_MID");
        b1.setTitle("Architecture Review Before You Scale");
        b1.setSubtitle("Book a 30 or 60-minute technical validation session with verified fractional CTOs.");
        b1.setCtaLabel("Run Get Matched");
        b1.setTargetUrl("/get-matched");
        b1.setActive(true);

        BannerEntity b2 = new BannerEntity();
        b2.setId("ban_2");
        b2.setSlot("DIRECTORY_TOP");
        b2.setTitle("Need Multiple Proposals Fast?");
        b2.setSubtitle("Post a scoped technical project or upgrade to Enterprise to match top 5 consultants.");
        b2.setCtaLabel("Compare Plans");
        b2.setTargetUrl("/pricing");
        b2.setActive(true);

        bannerRepository.saveAll(List.of(b1, b2));
    }

    private CategoryEntity cat(String id, String name, String subs) {
        CategoryEntity c = new CategoryEntity();
        c.setId(id);
        c.setName(name);
        c.setSubSubcategoriesCsv(subs);
        return c;
    }

    private UserEntity client(String id, String name, String email, String hash, String country, String city,
                              String company, String plan, boolean verified, String cycle, LocalDateTime expires, LocalDateTime created) {
        UserEntity u = new UserEntity();
        u.setId(id);
        u.setName(name);
        u.setEmail(email);
        u.setPasswordHash(hash);
        u.setRole("CLIENT");
        u.setCountry(country);
        u.setCity(city);
        u.setCompanyName(company);
        u.setClientPlan(plan);
        u.setCompanyVerified(verified);
        u.setPlanBillingCycle(cycle);
        u.setPlanExpiresAt(expires);
        u.setCreatedAt(created);
        return u;
    }

    private UserEntity conUser(String id, String name, String email, String hash, String country, String city, LocalDateTime created) {
        UserEntity u = new UserEntity();
        u.setId(id);
        u.setName(name);
        u.setEmail(email);
        u.setPasswordHash(hash);
        u.setRole("CONSULTANT");
        u.setCountry(country);
        u.setCity(city);
        u.setCreatedAt(created);
        return u;
    }

    private ConsultantEntity consultant(String id, String userId, String name, String headline, String bio,
                                        String sub, String subSub, String skills, String langsProg,
                                        String location, String country, String spoken, String hours, String tz,
                                        int rate, int fee30, int fee60, String availability, String tier,
                                        boolean featured, int completed, String cycle, LocalDateTime expires, LocalDateTime created) {
        ConsultantEntity c = new ConsultantEntity();
        c.setId(id);
        c.setUserId(userId);
        c.setName(name);
        c.setHeadline(headline);
        c.setBio(bio);
        c.setPrimaryCategory("Consultants");
        c.setSubcategory(sub);
        c.setSubSubcategory(subSub);
        c.setSkillsCsv(skills);
        c.setProgrammingLanguagesCsv(langsProg);
        c.setLanguagesSpokenCsv(spoken);
        c.setLocation(location);
        c.setCountry(country);
        c.setWorkingHours(hours);
        c.setTimezone(tz);
        c.setHourlyRateUsd(rate);
        c.setBudgetBracket(rules.determineBudgetBracket(rate));
        c.setSession30FeeUsd(fee30);
        c.setSession60FeeUsd(fee60);
        c.setAvailability(availability);
        c.setTier(tier);
        c.setFeaturedAddon(featured);
        c.setCompletedProjects(completed);
        c.setPlanBillingCycle(cycle);
        c.setPlanExpiresAt(expires);
        c.setCreatedAt(created);
        return c;
    }
}
