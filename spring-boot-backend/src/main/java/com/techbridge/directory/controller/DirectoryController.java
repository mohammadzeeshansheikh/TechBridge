package com.techbridge.directory.controller;

import com.techbridge.directory.exception.GlobalExceptionHandler.BusinessRuleException;
import com.techbridge.directory.model.ConsultantEntity;
import com.techbridge.directory.model.ReviewEntity;
import com.techbridge.directory.model.UserEntity;
import com.techbridge.directory.repository.*;
import com.techbridge.directory.security.JwtService;
import com.techbridge.directory.service.BusinessRulesService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class DirectoryController {

    private final ConsultantRepository consultantRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final BannerRepository bannerRepository;
    private final ReviewRepository reviewRepository;
    private final BookingRepository bookingRepository;
    private final ProjectRepository projectRepository;
    private final BusinessRulesService rules;

    @GetMapping("/showcase")
    public Map<String, Object> showcase() {
        List<Map<String, Object>> newConsultants = consultantRepository
                .findTop30ByCreatedAtAfterOrderByCreatedAtDesc(LocalDateTime.now().minusDays(30))
                .stream()
                .map(rules::enrichConsultant)
                .toList();

        List<Map<String, Object>> featuredConsultants = consultantRepository
                .findByFeaturedAddonTrueOrTier("EXCLUSIVE")
                .stream()
                .sorted((a, b) -> Integer.compare(
                        BusinessRulesService.TIER_RANK.getOrDefault(b.getTier(), 1),
                        BusinessRulesService.TIER_RANK.getOrDefault(a.getTier(), 1)))
                .map(rules::enrichConsultant)
                .toList();

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("newConsultants", newConsultants);
        res.put("featuredConsultants", featuredConsultants);
        res.put("banners", bannerRepository.findByActiveTrue());
        res.put("categories", categoryRepository.findAll().stream().map(rules::toCategoryDto).toList());
        return res;
    }

    @GetMapping("/consultants")
    public Map<String, Object> listAll(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "") String subcategory,
            @RequestParam(defaultValue = "") String subSubcategory,
            @RequestParam(defaultValue = "") String budgetBracket,
            @RequestParam(defaultValue = "") String tier,
            @RequestParam(defaultValue = "") String language,
            @RequestParam(defaultValue = "") String country,
            @RequestParam(defaultValue = "") String availability,
            @RequestParam(defaultValue = "tier_desc") String sort
    ) {
        String needle = q.trim().toLowerCase();
        List<ConsultantEntity> filtered = consultantRepository.findAll().stream()
                .filter(c -> needle.isEmpty()
                        || c.getName().toLowerCase().contains(needle)
                        || c.getHeadline().toLowerCase().contains(needle)
                        || (c.getBio() != null && c.getBio().toLowerCase().contains(needle))
                        || c.getSubcategory().toLowerCase().contains(needle)
                        || c.getSubSubcategory().toLowerCase().contains(needle)
                        || c.getSkillsCsv().toLowerCase().contains(needle)
                        || c.getProgrammingLanguagesCsv().toLowerCase().contains(needle))
                .filter(c -> subcategory.isBlank() || c.getSubcategory().equalsIgnoreCase(subcategory.trim()))
                .filter(c -> subSubcategory.isBlank() || c.getSubSubcategory().equalsIgnoreCase(subSubcategory.trim()))
                .filter(c -> budgetBracket.isBlank() || c.getBudgetBracket().equals(budgetBracket.trim()))
                .filter(c -> tier.isBlank() || c.getTier().equalsIgnoreCase(tier.trim()))
                .filter(c -> language.isBlank() || c.getLanguagesSpokenCsv().toLowerCase().contains(language.trim().toLowerCase()))
                .filter(c -> country.isBlank() || c.getCountry().toLowerCase().contains(country.trim().toLowerCase()))
                .filter(c -> availability.isBlank() || c.getAvailability().equalsIgnoreCase(availability.trim()))
                .toList();

        List<Map<String, Object>> list = new ArrayList<>(filtered.stream().map(rules::enrichConsultant).toList());
        switch (sort) {
            case "rate_asc" -> list.sort(Comparator.comparingInt(c -> (Integer) c.get("hourlyRateUsd")));
            case "rate_desc" -> list.sort((a, b) -> Integer.compare((Integer) b.get("hourlyRateUsd"), (Integer) a.get("hourlyRateUsd")));
            case "newest" -> list.sort((a, b) -> String.valueOf(b.get("createdAt")).compareTo(String.valueOf(a.get("createdAt"))));
            case "projects" -> list.sort((a, b) -> Integer.compare((Integer) b.get("completedProjects"), (Integer) a.get("completedProjects")));
            default -> list.sort((a, b) -> {
                int rankDiff = Integer.compare((Integer) b.get("tierRank"), (Integer) a.get("tierRank"));
                if (rankDiff != 0) return rankDiff;
                return Integer.compare((Integer) b.get("completedProjects"), (Integer) a.get("completedProjects"));
            });
        }

        return Map.of("items", list, "total", list.size());
    }

    @GetMapping("/consultants/{id}")
    public Map<String, Object> getOne(@PathVariable String id, Authentication authentication) {
        ConsultantEntity con = consultantRepository.findById(id)
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "CONSULTANT_NOT_FOUND", "Consultant profile not found."));

        List<ReviewEntity> cReviews = reviewRepository.findByConsultantIdOrderByCreatedAtDesc(con.getId());
        boolean canDirectChat = false;
        String chatBlockReason = "Sign in as a paid Client (Verified, Business, or Enterprise) to chat with Premium or Exclusive consultants.";
        boolean canReview = false;

        if (authentication != null && authentication.getPrincipal() instanceof JwtService.TokenClaims claims
                && "CLIENT".equals(claims.role())) {
            UserEntity client = userRepository.findById(claims.userId()).orElse(null);
            boolean consultantSupportsChat = "PREMIUM".equals(con.getTier()) || "EXCLUSIVE".equals(con.getTier());
            boolean clientSupportsChat = client != null && client.getClientPlan() != null && !"CLIENT_FREE".equals(client.getClientPlan());
            canDirectChat = consultantSupportsChat && clientSupportsChat;

            if (!consultantSupportsChat) {
                chatBlockReason = "Direct chat is available only with Premium Consultant or Exclusive Partner profiles.";
            } else if (!clientSupportsChat) {
                chatBlockReason = "Upgrade from Client Free to Client Verified, Business, or Enterprise to unlock direct chat.";
            } else {
                chatBlockReason = "";
            }

            boolean hasCompletedBooking = bookingRepository.existsByConsultantIdAndClientIdAndStatus(con.getId(), claims.userId(), "COMPLETED");
            boolean hasCompletedProject = projectRepository.existsByAssignedConsultantIdAndClientIdAndCompletionStatus(
                    con.getId(), claims.userId(), "ADMIN_APPROVED");
            canReview = hasCompletedBooking || hasCompletedProject;
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("consultant", rules.enrichConsultant(con));
        res.put("reviews", cReviews);
        res.put("permissions", Map.of(
                "canDirectChat", canDirectChat,
                "chatBlockReason", chatBlockReason,
                "canReview", canReview
        ));
        return res;
    }

    @PutMapping("/consultant/profile")
    @PreAuthorize("hasRole('CONSULTANT')")
    public Map<String, Object> updateSelfProfile(Authentication authentication, @RequestBody Map<String, Object> body) {
        JwtService.TokenClaims claims = (JwtService.TokenClaims) authentication.getPrincipal();
        ConsultantEntity con = consultantRepository.findByUserId(claims.userId())
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "PROFILE_NOT_FOUND", "Consultant profile not found."));

        if (body.get("headline") != null && String.valueOf(body.get("headline")).trim().length() < 8) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Headline must be at least 8 characters.");
        }
        if (body.get("hourlyRateUsd") != null) {
            int rate = Integer.parseInt(String.valueOf(body.get("hourlyRateUsd")));
            if (rate < 5 || rate > 2000) {
                throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Hourly rate must be between $5 and $2,000 USD.");
            }
            con.setHourlyRateUsd(rate);
            con.setBudgetBracket(rules.determineBudgetBracket(rate));
        }
        if (body.get("session30FeeUsd") != null) {
            int fee30 = Integer.parseInt(String.valueOf(body.get("session30FeeUsd")));
            if (fee30 < 5) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "30-minute fee must be at least $5 USD.");
            con.setSession30FeeUsd(fee30);
        }
        if (body.get("session60FeeUsd") != null) {
            int fee60 = Integer.parseInt(String.valueOf(body.get("session60FeeUsd")));
            if (fee60 < 10) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "60-minute fee must be at least $10 USD.");
            con.setSession60FeeUsd(fee60);
        }
        if (body.get("githubUrl") != null) {
            String gh = String.valueOf(body.get("githubUrl")).trim();
            if (!rules.isSafeHttpUrl(gh)) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "GitHub link must start with https:// or http://.");
            con.setGithubUrl(gh);
        }
        if (body.get("linkedinUrl") != null) {
            String li = String.valueOf(body.get("linkedinUrl")).trim();
            if (!rules.isSafeHttpUrl(li)) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "LinkedIn link must start with https:// or http://.");
            con.setLinkedinUrl(li);
        }

        if (body.get("name") != null) con.setName(String.valueOf(body.get("name")).trim());
        if (body.get("headline") != null) con.setHeadline(String.valueOf(body.get("headline")).trim());
        if (body.get("bio") != null) con.setBio(String.valueOf(body.get("bio")).trim());
        if (body.get("subcategory") != null) con.setSubcategory(String.valueOf(body.get("subcategory")).trim());
        if (body.get("subSubcategory") != null) con.setSubSubcategory(String.valueOf(body.get("subSubcategory")).trim());
        if (body.get("skills") != null) con.setSkillsCsv(rules.joinCsv(body.get("skills")));
        if (body.get("programmingLanguages") != null) con.setProgrammingLanguagesCsv(rules.joinCsv(body.get("programmingLanguages")));
        if (body.get("languagesSpoken") != null) con.setLanguagesSpokenCsv(rules.joinCsv(body.get("languagesSpoken")));
        if (body.get("location") != null) con.setLocation(String.valueOf(body.get("location")).trim());
        if (body.get("country") != null) con.setCountry(String.valueOf(body.get("country")).trim());
        if (body.get("workingHours") != null) con.setWorkingHours(String.valueOf(body.get("workingHours")).trim());
        if (body.get("timezone") != null) con.setTimezone(String.valueOf(body.get("timezone")).trim());
        if (body.get("availability") != null) con.setAvailability(String.valueOf(body.get("availability")).trim());

        consultantRepository.save(con);
        return Map.of("consultant", rules.enrichConsultant(con));
    }

    @PostMapping("/consultants/{id}/reviews")
    @PreAuthorize("hasRole('CLIENT')")
    public ResponseEntity<Map<String, Object>> postReview(
            @PathVariable String id,
            Authentication authentication,
            @RequestBody Map<String, Object> body
    ) {
        JwtService.TokenClaims claims = (JwtService.TokenClaims) authentication.getPrincipal();
        ConsultantEntity con = consultantRepository.findById(id)
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "CONSULTANT_NOT_FOUND", "Consultant not found."));
        UserEntity client = userRepository.findById(claims.userId())
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "Client account not found."));

        boolean completedBooking = bookingRepository.existsByConsultantIdAndClientIdAndStatus(con.getId(), client.getId(), "COMPLETED");
        boolean completedProject = projectRepository.existsByAssignedConsultantIdAndClientIdAndCompletionStatus(
                con.getId(), client.getId(), "ADMIN_APPROVED");
        if (!completedBooking && !completedProject) {
            throw new BusinessRuleException(HttpStatus.FORBIDDEN, "REVIEW_NOT_ELIGIBLE",
                    "Clients can review a consultant only after a completed booking or admin-approved project.");
        }

        int rating = body.get("rating") != null ? Integer.parseInt(String.valueOf(body.get("rating"))) : 0;
        String comment = body.get("comment") != null ? String.valueOf(body.get("comment")).trim() : "";
        if (rating < 1 || rating > 5) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Rating must be between 1 and 5.");
        }
        if (comment.length() < 10) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Review comment must be at least 10 characters.");
        }

        ReviewEntity rev = new ReviewEntity();
        rev.setId("rev_" + UUID.randomUUID().toString().substring(0, 8));
        rev.setConsultantId(con.getId());
        rev.setClientId(client.getId());
        String displayCompany = (client.getCompanyName() != null && !client.getCompanyName().isBlank())
                ? " (" + client.getCompanyName() + ")"
                : "";
        rev.setClientName(client.getName() + displayCompany);
        rev.setRating(rating);
        rev.setComment(comment);
        rev.setVerifiedVia(completedProject ? "PROJECT" : "BOOKING");
        rev.setCreatedAt(LocalDateTime.now());
        reviewRepository.save(rev);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("review", rev));
    }
}
