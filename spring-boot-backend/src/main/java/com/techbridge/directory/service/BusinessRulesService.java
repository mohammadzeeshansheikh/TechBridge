package com.techbridge.directory.service;

import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.techbridge.directory.model.*;
import com.techbridge.directory.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.json.JSONObject;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
@RequiredArgsConstructor
public class BusinessRulesService {

    public record ConsultantPlanRule(String label, String badge, int minProjects, String maxProjectsLabel, int monthlyUsd, int yearlyUsd, int leadFeeUsd) {}
    public record ClientPlanRule(String label, String badge, int monthlyUsd, int yearlyUsd, Integer maxActivePosts, int postFeeUsd, boolean directChat, int getMatchedTopN, boolean featuredPosts) {}
    public record BudgetRule(String label, int min, int max) {}
    public record GatewayResolution(String gateway, String currency, int multiplier) {}
    public record RankedMatch(ConsultantEntity consultant, int matchScore, List<String> reasons) {}
    public record EmailLogRecord(String id, String to, String template, String subject, String preview, String sentAt) {}

    public static final Map<String, Integer> TIER_RANK = Map.of(
            "STANDARD", 1,
            "VERIFIED", 2,
            "PREMIUM", 3,
            "EXCLUSIVE", 4
    );

    public static final Map<String, ConsultantPlanRule> CONSULTANT_PLANS = new LinkedHashMap<>();
    public static final Map<String, ClientPlanRule> CLIENT_PLANS = new LinkedHashMap<>();
    public static final Map<String, BudgetRule> BUDGET_BRACKETS = new LinkedHashMap<>();

    static {
        CONSULTANT_PLANS.put("STANDARD", new ConsultantPlanRule("Standard Member", "Standard Member", 0, "0 projects", 0, 0, 25));
        CONSULTANT_PLANS.put("VERIFIED", new ConsultantPlanRule("Verified Consultant", "Verified Consultant", 1, "1-5 projects", 29, 290, 5));
        CONSULTANT_PLANS.put("PREMIUM", new ConsultantPlanRule("Premium Consultant", "Premium Consultant", 6, "6-25 projects", 59, 590, 5));
        CONSULTANT_PLANS.put("EXCLUSIVE", new ConsultantPlanRule("Exclusive Partner", "Exclusive Partner", 26, "26+ projects", 149, 1490, 0));

        CLIENT_PLANS.put("CLIENT_FREE", new ClientPlanRule("Client Free", "Free Account", 0, 0, 1, 10, false, 3, false));
        CLIENT_PLANS.put("CLIENT_VERIFIED", new ClientPlanRule("Client Verified", "Verified Company", 9, 90, 3, 0, true, 3, false));
        CLIENT_PLANS.put("CLIENT_BUSINESS", new ClientPlanRule("Client Business", "Verified Business", 29, 290, 10, 0, true, 3, true));
        CLIENT_PLANS.put("CLIENT_ENTERPRISE", new ClientPlanRule("Client Enterprise", "Enterprise Partner", 79, 790, null, 0, true, 5, true));

        BUDGET_BRACKETS.put("UNDER_25", new BudgetRule("Under $25/hr", 0, 24));
        BUDGET_BRACKETS.put("25_50", new BudgetRule("$25-$50/hr", 25, 50));
        BUDGET_BRACKETS.put("50_100", new BudgetRule("$50-$100/hr", 51, 100));
        BUDGET_BRACKETS.put("100_200", new BudgetRule("$100-$200/hr", 101, 200));
        BUDGET_BRACKETS.put("200_PLUS", new BudgetRule("$200+/hr", 201, 10000));
    }

    private final ReviewRepository reviewRepository;
    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final List<EmailLogRecord> emailLogs = new CopyOnWriteArrayList<>();

    @Value("${app.razorpay.key-id:}")
    private String razorpayKeyId;

    @Value("${app.razorpay.key-secret:}")
    private String razorpayKeySecret;

    @Value("${spring.mail.username:}")
    private String mailFrom;

    public List<EmailLogRecord> getEmailLogs() {
        return emailLogs;
    }

    public EmailLogRecord addEmailLog(String to, String template, String subject, String preview) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender != null && mailFrom != null && !mailFrom.isBlank() && to.contains("@")) {
            try {
                SimpleMailMessage mail = new SimpleMailMessage();
                mail.setFrom(mailFrom);
                mail.setTo(to);
                mail.setSubject(subject);
                mail.setText(preview);
                mailSender.send(mail);
            } catch (Exception ignored) {
                // Keep log entry even if SMTP is in local preview mode
            }
        }
        EmailLogRecord log = new EmailLogRecord(
                "eml_" + UUID.randomUUID().toString().substring(0, 6),
                to,
                template,
                subject,
                preview,
                Instant.now().toString()
        );
        emailLogs.add(0, log);
        return log;
    }

    public String createPaymentReference(String gateway, String currency, int chargedAmount, String receiptPrefix) {
        if ("RAZORPAY".equals(gateway) && chargedAmount > 0
                && razorpayKeyId != null && !razorpayKeyId.isBlank()
                && razorpayKeySecret != null && !razorpayKeySecret.isBlank()) {
            try {
                RazorpayClient client = new RazorpayClient(razorpayKeyId, razorpayKeySecret);
                JSONObject options = new JSONObject();
                options.put("amount", chargedAmount * 100); // paise
                options.put("currency", currency);
                options.put("receipt", receiptPrefix + "_" + UUID.randomUUID().toString().substring(0, 8));
                Order order = client.orders.create(options);
                return order.get("id");
            } catch (Exception ignored) {
                // Fallback to test reference when Razorpay test credentials are not active
            }
        }
        return ("RAZORPAY".equals(gateway) ? "pay_test_rzp_" : "pi_test_stripe_")
                + UUID.randomUUID().toString().substring(0, 8);
    }

    public GatewayResolution resolveGateway(String country) {
        String norm = country == null ? "" : country.trim().toLowerCase();
        if (norm.equals("india") || norm.equals("in")) {
            return new GatewayResolution("RAZORPAY", "INR", 84);
        }
        return new GatewayResolution("STRIPE", "USD", 1);
    }

    public String determineBudgetBracket(int hourlyRateUsd) {
        if (hourlyRateUsd < 25) return "UNDER_25";
        if (hourlyRateUsd <= 50) return "25_50";
        if (hourlyRateUsd <= 100) return "50_100";
        if (hourlyRateUsd <= 200) return "100_200";
        return "200_PLUS";
    }

    public boolean isSafeHttpUrl(String rawUrl) {
        if (rawUrl == null || rawUrl.isBlank()) return true;
        try {
            URI uri = URI.create(rawUrl.trim());
            String scheme = uri.getScheme();
            return "http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme);
        } catch (Exception ex) {
            return false;
        }
    }

    public List<String> splitCsv(String csv) {
        if (csv == null || csv.isBlank()) return List.of();
        return Arrays.stream(csv.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
    }

    public String joinCsv(Object rawList) {
        if (rawList instanceof Collection<?> col) {
            return String.join(",", col.stream().map(String::valueOf).map(String::trim).filter(s -> !s.isEmpty()).toList());
        }
        if (rawList instanceof String str) {
            return String.join(",", splitCsv(str));
        }
        return "";
    }

    public Map<String, Object> toUserDto(UserEntity u) {
        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", u.getId());
        dto.put("name", u.getName());
        dto.put("email", u.getEmail());
        dto.put("role", u.getRole());
        dto.put("country", u.getCountry());
        dto.put("city", u.getCity());
        dto.put("companyName", u.getCompanyName());
        dto.put("clientPlan", u.getClientPlan());
        dto.put("companyVerified", u.isCompanyVerified());
        dto.put("planBillingCycle", u.getPlanBillingCycle());
        dto.put("planExpiresAt", u.getPlanExpiresAt() != null ? u.getPlanExpiresAt().toString() : null);
        dto.put("createdAt", u.getCreatedAt() != null ? u.getCreatedAt().toString() : null);
        return dto;
    }

    public Map<String, Object> toCategoryDto(CategoryEntity c) {
        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", c.getId());
        dto.put("name", c.getName());
        dto.put("subSubcategories", splitCsv(c.getSubSubcategoriesCsv()));
        return dto;
    }

    public Map<String, Object> toProjectDto(ProjectEntity p) {
        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", p.getId());
        dto.put("clientId", p.getClientId());
        dto.put("clientName", p.getClientName());
        dto.put("companyName", p.getCompanyName());
        dto.put("clientPlan", p.getClientPlan());
        dto.put("title", p.getTitle());
        dto.put("description", p.getDescription());
        dto.put("subcategory", p.getSubcategory());
        dto.put("subSubcategory", p.getSubSubcategory());
        dto.put("requiredSkills", splitCsv(p.getRequiredSkillsCsv()));
        dto.put("budgetBracket", p.getBudgetBracket());
        dto.put("preferredLanguage", p.getPreferredLanguage());
        dto.put("preferredLocation", p.getPreferredLocation());
        dto.put("isFeatured", p.isFeatured());
        dto.put("paymentGateway", p.getPaymentGateway());
        dto.put("paymentRef", p.getPaymentRef());
        dto.put("assignedConsultantId", p.getAssignedConsultantId());
        dto.put("assignedConsultantName", p.getAssignedConsultantName());
        dto.put("completionStatus", p.getCompletionStatus());
        dto.put("createdAt", p.getCreatedAt().toString());
        dto.put("expiresAt", p.getExpiresAt().toString());
        return dto;
    }

    public Map<String, Object> enrichConsultant(ConsultantEntity c) {
        List<ReviewEntity> cReviews = reviewRepository.findByConsultantIdOrderByCreatedAtDesc(c.getId());
        Double avg = cReviews.isEmpty() ? null :
                Math.round((cReviews.stream().mapToInt(ReviewEntity::getRating).average().orElse(0)) * 10.0) / 10.0;
        ConsultantPlanRule plan = CONSULTANT_PLANS.getOrDefault(c.getTier(), CONSULTANT_PLANS.get("STANDARD"));
        BudgetRule budget = BUDGET_BRACKETS.getOrDefault(c.getBudgetBracket(), BUDGET_BRACKETS.get("50_100"));

        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", c.getId());
        dto.put("userId", c.getUserId());
        dto.put("name", c.getName());
        dto.put("headline", c.getHeadline());
        dto.put("bio", c.getBio());
        dto.put("avatarUrl", c.getAvatarUrl());
        dto.put("primaryCategory", c.getPrimaryCategory());
        dto.put("subcategory", c.getSubcategory());
        dto.put("subSubcategory", c.getSubSubcategory());
        dto.put("skills", splitCsv(c.getSkillsCsv()));
        dto.put("programmingLanguages", splitCsv(c.getProgrammingLanguagesCsv()));
        dto.put("languagesSpoken", splitCsv(c.getLanguagesSpokenCsv()));
        dto.put("location", c.getLocation());
        dto.put("country", c.getCountry());
        dto.put("workingHours", c.getWorkingHours());
        dto.put("timezone", c.getTimezone());
        dto.put("hourlyRateUsd", c.getHourlyRateUsd());
        dto.put("budgetBracket", c.getBudgetBracket());
        dto.put("budgetLabel", budget.label());
        dto.put("session30FeeUsd", c.getSession30FeeUsd());
        dto.put("session60FeeUsd", c.getSession60FeeUsd());
        dto.put("availability", c.getAvailability());
        dto.put("githubUrl", c.getGithubUrl());
        dto.put("linkedinUrl", c.getLinkedinUrl());
        dto.put("portfolio", List.of());
        dto.put("tier", c.getTier());
        dto.put("badge", plan.badge());
        dto.put("tierLabel", plan.label());
        dto.put("tierRank", TIER_RANK.getOrDefault(c.getTier(), 1));
        dto.put("leadFeeUsd", plan.leadFeeUsd());
        dto.put("featuredAddon", c.isFeaturedAddon());
        dto.put("completedProjects", c.getCompletedProjects());
        dto.put("planBillingCycle", c.getPlanBillingCycle());
        dto.put("planExpiresAt", c.getPlanExpiresAt() != null ? c.getPlanExpiresAt().toString() : null);
        dto.put("isNew", c.getCreatedAt().isAfter(LocalDateTime.now().minusDays(30)));
        dto.put("isFeaturedInRow2", c.isFeaturedAddon() || "EXCLUSIVE".equals(c.getTier()));
        dto.put("reviewCount", cReviews.size());
        dto.put("averageRating", avg);
        dto.put("createdAt", c.getCreatedAt().toString());
        return dto;
    }

    public List<RankedMatch> computeRankedMatches(
            List<ConsultantEntity> allConsultants,
            String subcategory,
            String subSubcategory,
            List<String> skills,
            String budgetBracket,
            String language,
            String location,
            int topN
    ) {
        List<RankedMatch> scored = new ArrayList<>();
        for (ConsultantEntity c : allConsultants) {
            int score = 0;
            List<String> reasons = new ArrayList<>();

            if (subcategory != null && !subcategory.isBlank() && c.getSubcategory().equalsIgnoreCase(subcategory.trim())) {
                score += 30;
                reasons.add("Matches " + c.getSubcategory());
            }
            if (subSubcategory != null && !subSubcategory.isBlank() && c.getSubSubcategory().equalsIgnoreCase(subSubcategory.trim())) {
                score += 20;
                reasons.add("Specializes in " + c.getSubSubcategory());
            }
            if (skills != null && !skills.isEmpty()) {
                List<String> cSkills = splitCsv(c.getSkillsCsv()).stream().map(String::toLowerCase).toList();
                List<String> hits = skills.stream()
                        .filter(sk -> sk != null && !sk.isBlank())
                        .filter(sk -> cSkills.stream().anyMatch(cs -> cs.contains(sk.toLowerCase()) || sk.toLowerCase().contains(cs)))
                        .toList();
                if (!hits.isEmpty()) {
                    score += Math.min(25, hits.size() * 10);
                    reasons.add("Skills: " + String.join(", ", hits));
                }
            }
            if (budgetBracket != null && !budgetBracket.isBlank() && c.getBudgetBracket().equals(budgetBracket)) {
                score += 15;
                BudgetRule br = BUDGET_BRACKETS.get(budgetBracket);
                if (br != null) reasons.add("Fits " + br.label());
            }
            if (language != null && !language.isBlank()) {
                boolean langMatch = splitCsv(c.getLanguagesSpokenCsv()).stream()
                        .anyMatch(l -> l.toLowerCase().contains(language.toLowerCase()));
                if (langMatch) {
                    score += 10;
                    reasons.add("Speaks " + language);
                }
            }
            if (location != null && !location.isBlank()) {
                String locLower = location.toLowerCase();
                if (c.getCountry().toLowerCase().contains(locLower) || c.getLocation().toLowerCase().contains(locLower)) {
                    score += 10;
                    reasons.add("Located in " + c.getCountry());
                }
            }
            if ("Available Now".equalsIgnoreCase(c.getAvailability())) {
                score += 10;
                reasons.add("Available Now");
            } else if ("This Week".equalsIgnoreCase(c.getAvailability())) {
                score += 5;
            }

            scored.add(new RankedMatch(c, Math.min(100, score), reasons));
        }

        // Fixed Rule: ranked by TIER FIRST (4, 3, 2, 1), then matchScore descending
        scored.sort((a, b) -> {
            int tierDiff = TIER_RANK.getOrDefault(b.consultant().getTier(), 1)
                    - TIER_RANK.getOrDefault(a.consultant().getTier(), 1);
            if (tierDiff != 0) return tierDiff;
            return Integer.compare(b.matchScore(), a.matchScore());
        });

        return scored.stream().limit(topN).toList();
    }
}
