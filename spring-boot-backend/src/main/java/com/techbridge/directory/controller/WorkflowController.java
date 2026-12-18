package com.techbridge.directory.controller;

import com.techbridge.directory.exception.GlobalExceptionHandler.BusinessRuleException;
import com.techbridge.directory.model.*;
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
public class WorkflowController {

    private final UserRepository userRepository;
    private final ConsultantRepository consultantRepository;
    private final CategoryRepository categoryRepository;
    private final ProjectRepository projectRepository;
    private final LeadRepository leadRepository;
    private final BookingRepository bookingRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final ContactInquiryRepository contactInquiryRepository;
    private final BusinessRulesService rules;

    // -----------------------------
    // Membership & Featured Add-on Payments
    // -----------------------------
    @PostMapping("/payments/membership")
    public Map<String, Object> processMembershipPayment(Authentication authentication, @RequestBody Map<String, Object> body) {
        JwtService.TokenClaims claims = (JwtService.TokenClaims) authentication.getPrincipal();
        UserEntity user = userRepository.findById(claims.userId())
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User account not found."));

        String targetPlan = str(body.get("targetPlan"));
        String cycle = "YEARLY".equalsIgnoreCase(str(body.get("billingCycle"))) ? "YEARLY" : "MONTHLY";
        Object featuredObj = body.get("featuredAddon");
        BusinessRulesService.GatewayResolution gw = rules.resolveGateway(user.getCountry());

        if ("CONSULTANT".equals(user.getRole())) {
            ConsultantEntity con = consultantRepository.findByUserId(user.getId())
                    .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "PROFILE_NOT_FOUND", "Consultant profile not found."));

            int amountUsd = 0;
            if (!targetPlan.isEmpty()) {
                BusinessRulesService.ConsultantPlanRule plan = BusinessRulesService.CONSULTANT_PLANS.get(targetPlan);
                if (plan == null) {
                    throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "INVALID_PLAN", "Invalid consultant plan selected.");
                }
                if (con.getCompletedProjects() < plan.minProjects()) {
                    throw new BusinessRuleException(HttpStatus.FORBIDDEN, "TIER_INELIGIBLE",
                            "You have " + con.getCompletedProjects() + " admin-approved project(s). " + plan.label()
                                    + " requires at least " + plan.minProjects() + " approved project(s).");
                }
                con.setTier(targetPlan);
                con.setPlanBillingCycle(cycle);
                con.setPlanExpiresAt(LocalDateTime.now().plusDays("YEARLY".equals(cycle) ? 365 : 30));
                amountUsd += "YEARLY".equals(cycle) ? plan.yearlyUsd() : plan.monthlyUsd();
            }
            if (featuredObj instanceof Boolean b) {
                con.setFeaturedAddon(b);
                if (b) amountUsd += 50;
            }
            consultantRepository.save(con);

            int chargedAmount = amountUsd * gw.multiplier();
            String paymentRef = rules.createPaymentReference(gw.gateway(), gw.currency(), chargedAmount, "mbr");
            return Map.of(
                    "consultant", rules.enrichConsultant(con),
                    "payment", Map.of("gateway", gw.gateway(), "currency", gw.currency(), "amountUsd", amountUsd,
                            "chargedAmount", chargedAmount, "paymentRef", paymentRef, "testMode", true)
            );
        }

        if ("CLIENT".equals(user.getRole())) {
            BusinessRulesService.ClientPlanRule plan = BusinessRulesService.CLIENT_PLANS.get(targetPlan);
            if (plan == null) {
                throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "INVALID_PLAN", "Invalid client plan selected.");
            }
            user.setClientPlan(targetPlan);
            user.setPlanBillingCycle(cycle);
            user.setPlanExpiresAt(LocalDateTime.now().plusDays("YEARLY".equals(cycle) ? 365 : 30));
            if (!"CLIENT_FREE".equals(targetPlan)) user.setCompanyVerified(true);
            userRepository.save(user);

            int amountUsd = "YEARLY".equals(cycle) ? plan.yearlyUsd() : plan.monthlyUsd();
            int chargedAmount = amountUsd * gw.multiplier();
            String paymentRef = rules.createPaymentReference(gw.gateway(), gw.currency(), chargedAmount, "cli");
            return Map.of(
                    "user", rules.toUserDto(user),
                    "payment", Map.of("gateway", gw.gateway(), "currency", gw.currency(), "amountUsd", amountUsd,
                            "chargedAmount", chargedAmount, "paymentRef", paymentRef, "testMode", true)
            );
        }

        throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "UNSUPPORTED_ROLE", "Admin accounts do not use paid plans.");
    }

    // -----------------------------
    // Get Matched & Leads
    // -----------------------------
    @PostMapping("/matching/run")
    @PreAuthorize("hasRole('CLIENT')")
    public ResponseEntity<Map<String, Object>> runMatching(Authentication authentication, @RequestBody Map<String, Object> body) {
        JwtService.TokenClaims claims = (JwtService.TokenClaims) authentication.getPrincipal();
        UserEntity client = userRepository.findById(claims.userId())
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "Client account not found."));

        String projectTitle = str(body.get("projectTitle"));
        String subcategory = str(body.get("subcategory"));
        String subSubcategory = str(body.get("subSubcategory"));
        String budgetBracket = str(body.get("budgetBracket"));
        String language = str(body.get("language"));
        String location = str(body.get("location"));
        String summary = str(body.get("summary"));
        List<String> skills = body.get("skills") instanceof Collection<?> col
                ? col.stream().map(String::valueOf).toList()
                : rules.splitCsv(str(body.get("skills")));

        if (projectTitle.length() < 4) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Project title must be at least 4 characters.");
        }
        if (subcategory.isEmpty()) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Select a primary technology subcategory.");
        }

        String clientPlan = client.getClientPlan() != null ? client.getClientPlan() : "CLIENT_FREE";
        int topN = BusinessRulesService.CLIENT_PLANS.getOrDefault(clientPlan, BusinessRulesService.CLIENT_PLANS.get("CLIENT_FREE")).getMatchedTopN();

        List<BusinessRulesService.RankedMatch> ranked = rules.computeRankedMatches(
                consultantRepository.findAll(),
                subcategory, subSubcategory, skills, budgetBracket, language, location, topN
        );

        List<LeadEntity> createdLeads = new ArrayList<>();
        for (BusinessRulesService.RankedMatch rm : ranked) {
            LeadEntity lead = new LeadEntity();
            lead.setId("lead_" + UUID.randomUUID().toString().substring(0, 8));
            lead.setSource("GET_MATCHED");
            lead.setClientId(client.getId());
            lead.setClientName(client.getName());
            lead.setConsultantId(rm.consultant().getId());
            lead.setConsultantName(rm.consultant().getName());
            lead.setProjectTitle(projectTitle);
            lead.setSummary(summary.isEmpty() ? subcategory + " / " + (subSubcategory.isEmpty() ? "Advisory" : subSubcategory) + " request" : summary);
            lead.setMatchScore(rm.matchScore());
            lead.setLeadFeeUsd(0);
            lead.setUnlocked(true);
            lead.setStatus("NEW");
            lead.setCreatedAt(LocalDateTime.now());
            leadRepository.save(lead);
            createdLeads.add(lead);
        }

        List<Map<String, Object>> matchDtos = ranked.stream().map(rm -> Map.of(
                "consultant", rules.enrichConsultant(rm.consultant()),
                "matchScore", rm.matchScore(),
                "reasons", rm.reasons()
        )).toList();

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "topN", topN,
                "clientPlan", clientPlan,
                "matches", matchDtos,
                "createdLeads", createdLeads
        ));
    }

    @GetMapping("/leads")
    public Map<String, Object> listLeads(Authentication authentication) {
        JwtService.TokenClaims claims = (JwtService.TokenClaims) authentication.getPrincipal();
        if ("ADMIN".equals(claims.role())) {
            return Map.of("items", leadRepository.findAll());
        }
        if ("CONSULTANT".equals(claims.role())) {
            Optional<ConsultantEntity> con = consultantRepository.findByUserId(claims.userId());
            return Map.of("items", con.map(c -> leadRepository.findByConsultantIdOrderByCreatedAtDesc(c.getId())).orElse(List.of()));
        }
        return Map.of("items", leadRepository.findByClientIdOrderByCreatedAtDesc(claims.userId()));
    }

    @PostMapping("/leads/{id}/unlock")
    @PreAuthorize("hasRole('CONSULTANT')")
    public Map<String, Object> unlockLead(@PathVariable String id, Authentication authentication) {
        JwtService.TokenClaims claims = (JwtService.TokenClaims) authentication.getPrincipal();
        ConsultantEntity con = consultantRepository.findByUserId(claims.userId())
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "PROFILE_NOT_FOUND", "Consultant profile not found."));
        LeadEntity lead = leadRepository.findById(id)
                .filter(l -> l.getConsultantId().equals(con.getId()))
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "LEAD_NOT_FOUND", "Lead not found."));

        boolean isFreeSource = "GET_MATCHED".equals(lead.getSource()) || "AI_CHATBOT".equals(lead.getSource());
        int feeUsd = isFreeSource ? 0 : BusinessRulesService.CONSULTANT_PLANS.getOrDefault(con.getTier(),
                BusinessRulesService.CONSULTANT_PLANS.get("STANDARD")).leadFeeUsd();
        BusinessRulesService.GatewayResolution gw = rules.resolveGateway(con.getCountry());
        int chargedAmount = feeUsd * gw.multiplier();

        lead.setLeadFeeUsd(feeUsd);
        lead.setUnlocked(true);
        lead.setStatus("UNLOCKED");
        leadRepository.save(lead);

        String paymentRef = feeUsd == 0 ? "FREE_TIER_LEAD"
                : rules.createPaymentReference(gw.gateway(), gw.currency(), chargedAmount, "lead");
        return Map.of(
                "lead", lead,
                "payment", Map.of("gateway", gw.gateway(), "currency", gw.currency(), "amountUsd", feeUsd,
                        "chargedAmount", chargedAmount, "paymentRef", paymentRef, "testMode", true)
        );
    }

    // -----------------------------
    // Projects & 3-Step Completion Workflow
    // -----------------------------
    @GetMapping("/projects")
    public Map<String, Object> listProjects() {
        List<Map<String, Object>> items = projectRepository.findAllByOrderByIsFeaturedDescCreatedAtDesc()
                .stream().map(rules::toProjectDto).toList();
        return Map.of("items", items);
    }

    @PostMapping("/projects")
    @PreAuthorize("hasRole('CLIENT')")
    public ResponseEntity<Map<String, Object>> createProject(Authentication authentication, @RequestBody Map<String, Object> body) {
        JwtService.TokenClaims claims = (JwtService.TokenClaims) authentication.getPrincipal();
        UserEntity client = userRepository.findById(claims.userId())
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "Client account not found."));

        String title = str(body.get("title"));
        String description = str(body.get("description"));
        String subcategory = str(body.get("subcategory"));
        String subSubcategory = str(body.get("subSubcategory"));
        String budgetBracket = str(body.get("budgetBracket"));
        String preferredLanguage = str(body.get("preferredLanguage"));
        String preferredLocation = str(body.get("preferredLocation"));
        String assignedConsultantId = str(body.get("assignedConsultantId"));

        if (title.length() < 6) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Project title must be at least 6 characters.");
        if (description.length() < 15) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Description must be at least 15 characters.");
        if (subcategory.isEmpty()) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Select a subcategory.");
        if (!BusinessRulesService.BUDGET_BRACKETS.containsKey(budgetBracket)) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Select a valid USD hourly budget bracket.");
        }

        String plan = client.getClientPlan() != null ? client.getClientPlan() : "CLIENT_FREE";
        BusinessRulesService.ClientPlanRule planRules = BusinessRulesService.CLIENT_PLANS.getOrDefault(plan, BusinessRulesService.CLIENT_PLANS.get("CLIENT_FREE"));
        long activeCount = projectRepository.countByClientIdAndCompletionStatusNot(client.getId(), "ADMIN_APPROVED");

        if (planRules.maxActivePosts() != null && activeCount >= planRules.maxActivePosts()) {
            throw new BusinessRuleException(HttpStatus.FORBIDDEN, "POST_LIMIT_REACHED",
                    planRules.label() + " allows up to " + planRules.maxActivePosts() + " active project post(s) at a time. Upgrade your client plan for higher limits.");
        }

        BusinessRulesService.GatewayResolution gw = rules.resolveGateway(client.getCountry());
        int postFeeUsd = planRules.postFeeUsd();
        int chargedAmount = postFeeUsd * gw.multiplier();
        String paymentRef = postFeeUsd > 0
                ? rules.createPaymentReference(gw.gateway(), gw.currency(), chargedAmount, "post")
                : null;

        ConsultantEntity assigned = !assignedConsultantId.isEmpty()
                ? consultantRepository.findById(assignedConsultantId).orElse(null)
                : null;

        ProjectEntity post = new ProjectEntity();
        post.setId("prj_" + UUID.randomUUID().toString().substring(0, 8));
        post.setClientId(client.getId());
        post.setClientName(client.getName());
        post.setCompanyName(client.getCompanyName() != null && !client.getCompanyName().isBlank() ? client.getCompanyName() : client.getName());
        post.setClientPlan(plan);
        post.setTitle(title);
        post.setDescription(description);
        post.setSubcategory(subcategory);
        post.setSubSubcategory(subSubcategory);
        post.setRequiredSkillsCsv(rules.joinCsv(body.get("requiredSkills")));
        post.setBudgetBracket(budgetBracket);
        post.setPreferredLanguage(preferredLanguage.isEmpty() ? "English" : preferredLanguage);
        post.setPreferredLocation(preferredLocation.isEmpty() ? client.getCountry() : preferredLocation);
        post.setFeatured(planRules.featuredPosts());
        post.setPaymentGateway(postFeeUsd > 0 ? gw.gateway() : null);
        post.setPaymentRef(paymentRef);
        if (assigned != null) {
            post.setAssignedConsultantId(assigned.getId());
            post.setAssignedConsultantName(assigned.getName());
            post.setCompletionStatus("IN_PROGRESS");
        } else {
            post.setCompletionStatus("OPEN");
        }
        post.setCreatedAt(LocalDateTime.now());
        post.setExpiresAt(LocalDateTime.now().plusDays(30));
        projectRepository.save(post);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("project", rules.toProjectDto(post));
        res.put("payment", postFeeUsd > 0 ? Map.of(
                "gateway", gw.gateway(), "currency", gw.currency(), "amountUsd", postFeeUsd,
                "chargedAmount", chargedAmount, "paymentRef", paymentRef, "testMode", true) : null);
        return ResponseEntity.status(HttpStatus.CREATED).body(res);
    }

    @PostMapping("/projects/{id}/claim")
    @PreAuthorize("hasRole('CONSULTANT')")
    public Map<String, Object> claimProject(@PathVariable String id, Authentication authentication) {
        JwtService.TokenClaims claims = (JwtService.TokenClaims) authentication.getPrincipal();
        ConsultantEntity con = consultantRepository.findByUserId(claims.userId())
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "PROFILE_NOT_FOUND", "Consultant profile not found."));
        ProjectEntity prj = projectRepository.findById(id)
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "PROJECT_NOT_FOUND", "Project not found."));
        if (!"OPEN".equals(prj.getCompletionStatus())) {
            throw new BusinessRuleException(HttpStatus.CONFLICT, "INVALID_STATE", "Project is already assigned or completed.");
        }
        prj.setAssignedConsultantId(con.getId());
        prj.setAssignedConsultantName(con.getName());
        prj.setCompletionStatus("IN_PROGRESS");
        projectRepository.save(prj);
        return Map.of("project", rules.toProjectDto(prj));
    }

    @PostMapping("/projects/{id}/consultant-done")
    @PreAuthorize("hasRole('CONSULTANT')")
    public Map<String, Object> consultantMarkDone(@PathVariable String id, Authentication authentication) {
        JwtService.TokenClaims claims = (JwtService.TokenClaims) authentication.getPrincipal();
        ConsultantEntity con = consultantRepository.findByUserId(claims.userId())
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "PROFILE_NOT_FOUND", "Consultant profile not found."));
        ProjectEntity prj = projectRepository.findById(id)
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "PROJECT_NOT_FOUND", "Project not found."));
        if (!con.getId().equals(prj.getAssignedConsultantId())) {
            throw new BusinessRuleException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Only the assigned consultant can mark this project done.");
        }
        if (!"IN_PROGRESS".equals(prj.getCompletionStatus()) && !"OPEN".equals(prj.getCompletionStatus())) {
            throw new BusinessRuleException(HttpStatus.CONFLICT, "INVALID_STATE", "Cannot mark done from status " + prj.getCompletionStatus());
        }
        prj.setCompletionStatus("CONSULTANT_DONE");
        projectRepository.save(prj);
        return Map.of("project", rules.toProjectDto(prj));
    }

    @PostMapping("/projects/{id}/client-confirm")
    @PreAuthorize("hasRole('CLIENT')")
    public Map<String, Object> clientConfirmDone(@PathVariable String id, Authentication authentication) {
        JwtService.TokenClaims claims = (JwtService.TokenClaims) authentication.getPrincipal();
        ProjectEntity prj = projectRepository.findById(id)
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "PROJECT_NOT_FOUND", "Project not found."));
        if (!claims.userId().equals(prj.getClientId())) {
            throw new BusinessRuleException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Only the project owner client can confirm completion.");
        }
        if (!"CONSULTANT_DONE".equals(prj.getCompletionStatus())) {
            throw new BusinessRuleException(HttpStatus.CONFLICT, "INVALID_STATE", "Consultant must mark the project done before client confirmation.");
        }
        prj.setCompletionStatus("CLIENT_CONFIRMED");
        projectRepository.save(prj);
        return Map.of("project", rules.toProjectDto(prj));
    }

    // -----------------------------
    // Bookings & Direct Chat
    // -----------------------------
    @GetMapping("/bookings")
    public Map<String, Object> listBookings(Authentication authentication) {
        JwtService.TokenClaims claims = (JwtService.TokenClaims) authentication.getPrincipal();
        if ("ADMIN".equals(claims.role())) {
            return Map.of("items", bookingRepository.findAll());
        }
        if ("CONSULTANT".equals(claims.role())) {
            Optional<ConsultantEntity> con = consultantRepository.findByUserId(claims.userId());
            return Map.of("items", con.map(c -> bookingRepository.findByConsultantIdOrderByCreatedAtDesc(c.getId())).orElse(List.of()));
        }
        return Map.of("items", bookingRepository.findByClientIdOrderByCreatedAtDesc(claims.userId()));
    }

    @PostMapping("/bookings")
    @PreAuthorize("hasRole('CLIENT')")
    public ResponseEntity<Map<String, Object>> createBooking(Authentication authentication, @RequestBody Map<String, Object> body) {
        JwtService.TokenClaims claims = (JwtService.TokenClaims) authentication.getPrincipal();
        UserEntity client = userRepository.findById(claims.userId())
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "Client account not found."));
        ConsultantEntity con = consultantRepository.findById(str(body.get("consultantId")))
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "CONSULTANT_NOT_FOUND", "Consultant not found."));

        int duration = body.get("durationMinutes") != null ? Integer.parseInt(String.valueOf(body.get("durationMinutes"))) : 0;
        String scheduledFor = str(body.get("scheduledFor"));
        String topic = str(body.get("topic"));

        if (duration != 30 && duration != 60) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Select 30 or 60 minutes.");
        if (scheduledFor.isEmpty()) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Select a date and time.");
        if (topic.length() < 5) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Describe your session topic (min 5 chars).");

        int amountUsd = duration == 30 ? con.getSession30FeeUsd() : con.getSession60FeeUsd();
        BusinessRulesService.GatewayResolution gw = rules.resolveGateway(client.getCountry());
        int chargedAmount = amountUsd * gw.multiplier();
        String paymentRef = rules.createPaymentReference(gw.gateway(), gw.currency(), chargedAmount, "bkg");

        BookingEntity booking = new BookingEntity();
        booking.setId("bkg_" + UUID.randomUUID().toString().substring(0, 8));
        booking.setConsultantId(con.getId());
        booking.setConsultantName(con.getName());
        booking.setClientId(client.getId());
        booking.setClientName(client.getName());
        booking.setDurationMinutes(duration);
        booking.setScheduledFor(scheduledFor);
        booking.setTopic(topic);
        booking.setAmountUsd(amountUsd);
        booking.setCurrency(gw.currency());
        booking.setChargedAmount(chargedAmount);
        booking.setGateway(gw.gateway());
        booking.setPaymentRef(paymentRef);
        booking.setStatus("CONFIRMED");
        booking.setCreatedAt(LocalDateTime.now());
        bookingRepository.save(booking);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "booking", booking,
                "payment", Map.of("gateway", gw.gateway(), "currency", gw.currency(), "amountUsd", amountUsd,
                        "chargedAmount", chargedAmount, "paymentRef", paymentRef, "testMode", true)
        ));
    }

    @PostMapping("/bookings/{id}/complete")
    public Map<String, Object> completeBooking(@PathVariable String id, Authentication authentication) {
        JwtService.TokenClaims claims = (JwtService.TokenClaims) authentication.getPrincipal();
        BookingEntity booking = bookingRepository.findById(id)
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "BOOKING_NOT_FOUND", "Booking not found."));
        ConsultantEntity con = consultantRepository.findById(booking.getConsultantId()).orElse(null);

        boolean isParticipant = booking.getClientId().equals(claims.userId())
                || (con != null && con.getUserId().equals(claims.userId()))
                || "ADMIN".equals(claims.role());
        if (!isParticipant) {
            throw new BusinessRuleException(HttpStatus.FORBIDDEN, "FORBIDDEN", "You cannot modify this booking.");
        }
        booking.setStatus("COMPLETED");
        bookingRepository.save(booking);
        return Map.of("booking", booking);
    }

    @GetMapping("/chat/{consultantId}")
    public Map<String, Object> getChat(
            @PathVariable String consultantId,
            @RequestParam(required = false) String clientId,
            Authentication authentication
    ) {
        JwtService.TokenClaims claims = (JwtService.TokenClaims) authentication.getPrincipal();
        ConsultantEntity con = consultantRepository.findById(consultantId)
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "CONSULTANT_NOT_FOUND", "Consultant not found."));

        if ("CONSULTANT".equals(claims.role())) {
            if (!con.getUserId().equals(claims.userId())) {
                throw new BusinessRuleException(HttpStatus.FORBIDDEN, "FORBIDDEN", "You can only view your own chat threads.");
            }
            List<ChatMessageEntity> items = (clientId != null && !clientId.isBlank())
                    ? chatMessageRepository.findByConsultantIdAndClientIdOrderByCreatedAtAsc(con.getId(), clientId)
                    : chatMessageRepository.findByConsultantIdOrderByCreatedAtAsc(con.getId());
            return Map.of("items", items);
        }

        if ("CLIENT".equals(claims.role())) {
            UserEntity client = userRepository.findById(claims.userId())
                    .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "Client account not found."));
            boolean consultantAllowed = "PREMIUM".equals(con.getTier()) || "EXCLUSIVE".equals(con.getTier());
            boolean clientAllowed = client.getClientPlan() != null && !"CLIENT_FREE".equals(client.getClientPlan());
            if (!consultantAllowed || !clientAllowed) {
                throw new BusinessRuleException(HttpStatus.FORBIDDEN, "CHAT_LOCKED",
                        "Direct chat requires a Premium/Exclusive consultant and a paid Client plan.");
            }
            return Map.of("items", chatMessageRepository.findByConsultantIdAndClientIdOrderByCreatedAtAsc(con.getId(), client.getId()));
        }

        return Map.of("items", chatMessageRepository.findByConsultantIdOrderByCreatedAtAsc(con.getId()));
    }

    @PostMapping("/chat/{consultantId}")
    public ResponseEntity<Map<String, Object>> sendChat(
            @PathVariable String consultantId,
            Authentication authentication,
            @RequestBody Map<String, Object> body
    ) {
        JwtService.TokenClaims claims = (JwtService.TokenClaims) authentication.getPrincipal();
        ConsultantEntity con = consultantRepository.findById(consultantId)
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "CONSULTANT_NOT_FOUND", "Consultant not found."));
        String text = str(body.get("text"));
        if (text.isEmpty()) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Message cannot be empty.");

        if ("CLIENT".equals(claims.role())) {
            UserEntity client = userRepository.findById(claims.userId())
                    .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "Client account not found."));
            boolean consultantAllowed = "PREMIUM".equals(con.getTier()) || "EXCLUSIVE".equals(con.getTier());
            boolean clientAllowed = client.getClientPlan() != null && !"CLIENT_FREE".equals(client.getClientPlan());
            if (!consultantAllowed || !clientAllowed) {
                throw new BusinessRuleException(HttpStatus.FORBIDDEN, "CHAT_LOCKED",
                        "Direct chat opens only when the consultant is Premium/Exclusive AND the client is on a paid plan.");
            }
            ChatMessageEntity msg = new ChatMessageEntity();
            msg.setId("msg_" + UUID.randomUUID().toString().substring(0, 8));
            msg.setConsultantId(con.getId());
            msg.setClientId(client.getId());
            msg.setSenderRole("CLIENT");
            msg.setSenderName(client.getName());
            msg.setText(text);
            msg.setCreatedAt(LocalDateTime.now());
            chatMessageRepository.save(msg);
            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message", msg));
        }

        if ("CONSULTANT".equals(claims.role())) {
            if (!con.getUserId().equals(claims.userId())) {
                throw new BusinessRuleException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Unauthorized chat thread.");
            }
            String targetClientId = str(body.get("clientId"));
            UserEntity targetClient = userRepository.findById(targetClientId)
                    .filter(u -> "CLIENT".equals(u.getRole()))
                    .orElseThrow(() -> new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Select a client recipient."));
            boolean consultantAllowed = "PREMIUM".equals(con.getTier()) || "EXCLUSIVE".equals(con.getTier());
            boolean clientAllowed = targetClient.getClientPlan() != null && !"CLIENT_FREE".equals(targetClient.getClientPlan());
            if (!consultantAllowed || !clientAllowed) {
                throw new BusinessRuleException(HttpStatus.FORBIDDEN, "CHAT_LOCKED", "Direct chat rules not met for this pair.");
            }
            ChatMessageEntity msg = new ChatMessageEntity();
            msg.setId("msg_" + UUID.randomUUID().toString().substring(0, 8));
            msg.setConsultantId(con.getId());
            msg.setClientId(targetClient.getId());
            msg.setSenderRole("CONSULTANT");
            msg.setSenderName(con.getName());
            msg.setText(text);
            msg.setCreatedAt(LocalDateTime.now());
            chatMessageRepository.save(msg);
            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message", msg));
        }

        throw new BusinessRuleException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Admins do not send direct chat messages.");
    }

    // -----------------------------
    // Contact Us & AI Consultant Advisor Chatbot
    // -----------------------------
    @PostMapping("/contact")
    public ResponseEntity<Map<String, Object>> submitContact(@RequestBody Map<String, Object> body) {
        String name = str(body.get("name"));
        String email = str(body.get("email"));
        String subject = str(body.get("subject"));
        String message = str(body.get("message"));

        if (name.length() < 2) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Name is required.");
        if (!email.contains("@")) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Valid email is required.");
        if (subject.length() < 3) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Subject is required.");
        if (message.length() < 10) throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Message must be at least 10 characters.");

        ContactInquiryEntity inquiry = new ContactInquiryEntity();
        inquiry.setId("inq_" + UUID.randomUUID().toString().substring(0, 8));
        inquiry.setName(name);
        inquiry.setEmail(email);
        inquiry.setSubject(subject);
        inquiry.setMessage(message);
        inquiry.setCreatedAt(LocalDateTime.now());
        contactInquiryRepository.save(inquiry);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("inquiry", inquiry));
    }

    @PostMapping("/ai/chat")
    public ResponseEntity<Map<String, Object>> aiAdvisorChat(Authentication authentication, @RequestBody Map<String, Object> body) {
        String message = str(body.get("message"));
        String subcategory = str(body.get("subcategory"));
        String budgetBracket = str(body.get("budgetBracket"));
        boolean confirmLead = Boolean.TRUE.equals(body.get("confirmLead"));

        if (message.isEmpty() && !confirmLead) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Enter a question or technical requirement.");
        }

        if (confirmLead) {
            if (authentication == null || !(authentication.getPrincipal() instanceof JwtService.TokenClaims claims)
                    || !"CLIENT".equals(claims.role())) {
                throw new BusinessRuleException(HttpStatus.UNAUTHORIZED, "CLIENT_AUTH_REQUIRED",
                        "Sign in as a Client account before confirming a consultant lead.");
            }
            UserEntity client = userRepository.findById(claims.userId())
                    .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "Client not found."));
            List<String> recIds = body.get("recommendedConsultantIds") instanceof Collection<?> col
                    ? col.stream().map(String::valueOf).limit(3).toList()
                    : List.of();
            List<LeadEntity> created = new ArrayList<>();
            for (String cid : recIds) {
                Optional<ConsultantEntity> conOpt = consultantRepository.findById(cid);
                if (conOpt.isPresent()) {
                    ConsultantEntity con = conOpt.get();
                    LeadEntity lead = new LeadEntity();
                    lead.setId("lead_" + UUID.randomUUID().toString().substring(0, 8));
                    lead.setSource("AI_CHATBOT");
                    lead.setClientId(client.getId());
                    lead.setClientName(client.getName());
                    lead.setConsultantId(con.getId());
                    lead.setConsultantName(con.getName());
                    String titleSnippet = message.isEmpty() ? con.getSubSubcategory() : message.substring(0, Math.min(60, message.length()));
                    lead.setProjectTitle("AI Advisor Recommendation: " + titleSnippet);
                    lead.setSummary(message.isEmpty() ? "Client confirmed AI chatbot recommendation." : message);
                    lead.setMatchScore(92);
                    lead.setLeadFeeUsd(0);
                    lead.setUnlocked(true);
                    lead.setStatus("NEW");
                    lead.setCreatedAt(LocalDateTime.now());
                    leadRepository.save(lead);
                    created.add(lead);
                }
            }
            String names = String.join(", ", created.stream().map(LeadEntity::getConsultantName).toList());
            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                    "reply", "Confirmed. I created " + created.size() + " free Get Matched lead(s) for " + names + ".",
                    "recommendations", List.of(),
                    "createdLeads", created,
                    "awaitingConfirmation", false
            ));
        }

        List<String> tokens = Arrays.stream(message.toLowerCase().split("[\\s,./]+"))
                .filter(w -> w.length() > 2)
                .toList();

        String inferredSub = subcategory;
        if (inferredSub.isEmpty()) {
            inferredSub = categoryRepository.findAll().stream()
                    .filter(cat -> tokens.stream().anyMatch(t ->
                            cat.getName().toLowerCase().contains(t) || cat.getSubSubcategoriesCsv().toLowerCase().contains(t)))
                    .map(CategoryEntity::getName)
                    .findFirst()
                    .orElse("");
        }

        List<BusinessRulesService.RankedMatch> ranked = rules.computeRankedMatches(
                consultantRepository.findAll(),
                inferredSub, "", tokens, budgetBracket, "", "", 3
        );

        List<Map<String, Object>> recPayload = ranked.stream().map(r -> {
            ConsultantEntity c = r.consultant();
            String badge = BusinessRulesService.CONSULTANT_PLANS.getOrDefault(c.getTier(),
                    BusinessRulesService.CONSULTANT_PLANS.get("STANDARD")).badge();
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", c.getId());
            m.put("name", c.getName());
            m.put("tier", badge);
            m.put("subcategory", c.getSubcategory() + " · " + c.getSubSubcategory());
            m.put("hourlyRateUsd", c.getHourlyRateUsd());
            m.put("location", c.getLocation());
            m.put("availability", c.getAvailability());
            m.put("matchScore", r.matchScore());
            return m;
        }).toList();

        StringBuilder reply = new StringBuilder();
        reply.append("Based on live directory availability and tier priority (Exclusive Partner -> Premium -> Verified -> Standard), here are the top ")
                .append(recPayload.size()).append(" matches:\n");
        for (int i = 0; i < recPayload.size(); i++) {
            Map<String, Object> r = recPayload.get(i);
            reply.append(i + 1).append(". ").append(r.get("name")).append(" (").append(r.get("tier")).append(") — ")
                    .append(r.get("subcategory")).append(", $").append(r.get("hourlyRateUsd")).append("/hr, ")
                    .append(r.get("availability")).append("\n");
        }
        reply.append("\nWould you like me to create a matched lead for these consultants?");

        return ResponseEntity.ok(Map.of(
                "reply", reply.toString(),
                "recommendations", recPayload,
                "awaitingConfirmation", true
        ));
    }

    private String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }
}
