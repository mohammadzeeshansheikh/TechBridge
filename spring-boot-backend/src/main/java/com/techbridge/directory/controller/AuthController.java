package com.techbridge.directory.controller;

import com.techbridge.directory.exception.GlobalExceptionHandler.BusinessRuleException;
import com.techbridge.directory.model.CategoryEntity;
import com.techbridge.directory.model.ConsultantEntity;
import com.techbridge.directory.model.UserEntity;
import com.techbridge.directory.repository.CategoryRepository;
import com.techbridge.directory.repository.ConsultantRepository;
import com.techbridge.directory.repository.UserRepository;
import com.techbridge.directory.security.JwtService;
import com.techbridge.directory.service.BusinessRulesService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private static final String ADMIN_USER_ID = "usr_admin_1";
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    @Value("${app.admin.passcode:}")
    private String configuredAdminPasscode;

    @Value("${app.demo-login.enabled:true}")
    private boolean demoLoginEnabled;

    private final UserRepository userRepository;
    private final ConsultantRepository consultantRepository;
    private final CategoryRepository categoryRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final BusinessRulesService rules;

    @GetMapping("/admin/status")
    public Map<String, Object> adminStatus() {
        boolean envSet = configuredAdminPasscode != null && !configuredAdminPasscode.isBlank();
        boolean claimed = userRepository.findById(ADMIN_USER_ID).isPresent();
        String mode = envSet ? "ENV_PASSCODE" : (claimed ? "CLAIMED" : "UNCLAIMED");
        return Map.of("configured", envSet || claimed, "mode", mode);
    }

    @PostMapping("/admin/claim")
    public synchronized ResponseEntity<Map<String, Object>> claimAdmin(@RequestBody(required = false) Map<String, Object> body) {
        boolean envSet = configuredAdminPasscode != null && !configuredAdminPasscode.isBlank();
        if (envSet || userRepository.findById(ADMIN_USER_ID).isPresent()) {
            throw new BusinessRuleException(HttpStatus.CONFLICT, "ADMIN_ALREADY_CONFIGURED", "Admin access is already configured. Please sign in.");
        }

        String password = body != null && body.get("password") != null ? String.valueOf(body.get("password")) : "";
        if (password.length() < 8) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Password must be at least 8 characters long.");
        }

        UserEntity admin = new UserEntity();
        admin.setId(ADMIN_USER_ID);
        admin.setName("Directory Administrator");
        admin.setEmail("admin@techbridge.directory");
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setRole("ADMIN");
        admin.setCountry("Global");
        admin.setCity("Operations");
        admin.setCreatedAt(LocalDateTime.now());
        userRepository.save(admin);

        String token = jwtService.signToken(ADMIN_USER_ID, "ADMIN", admin.getEmail());
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "token", token,
                "user", rules.toUserDto(admin)
        ));
    }

    @PostMapping("/admin/login")
    public Map<String, Object> adminLogin(@RequestBody(required = false) Map<String, Object> body) {
        String password = body != null && body.get("password") != null ? String.valueOf(body.get("password")) : "";
        if (password.isEmpty()) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Enter the admin password.");
        }

        UserEntity adminUser = userRepository.findById(ADMIN_USER_ID).orElse(null);
        boolean valid;
        if (configuredAdminPasscode != null && !configuredAdminPasscode.isBlank()) {
            valid = MessageDigest.isEqual(
                    password.getBytes(StandardCharsets.UTF_8),
                    configuredAdminPasscode.trim().getBytes(StandardCharsets.UTF_8)
            );
        } else if (adminUser != null) {
            valid = passwordEncoder.matches(password, adminUser.getPasswordHash());
        } else {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "ADMIN_UNCLAIMED", "Admin access has not been claimed yet.");
        }

        if (!valid) {
            throw new BusinessRuleException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid admin password.");
        }

        Map<String, Object> userPayload = adminUser != null ? rules.toUserDto(adminUser) : Map.of(
                "id", ADMIN_USER_ID,
                "name", "Directory Administrator",
                "email", "admin@techbridge.directory",
                "role", "ADMIN",
                "country", "Global",
                "city", "Operations"
        );
        String token = jwtService.signToken(ADMIN_USER_ID, "ADMIN", "admin@techbridge.directory");
        return Map.of("token", token, "user", userPayload);
    }

    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> register(@RequestBody(required = false) Map<String, Object> body) {
        if (body == null) body = Map.of();
        String name = stringVal(body.get("name"));
        String email = stringVal(body.get("email")).toLowerCase();
        String password = body.get("password") != null ? String.valueOf(body.get("password")) : "";
        String role = stringVal(body.get("role")).toUpperCase();
        String country = stringVal(body.get("country"));
        String city = stringVal(body.get("city"));
        String companyName = stringVal(body.get("companyName"));
        String subcategory = stringVal(body.get("subcategory"));
        String subSubcategory = stringVal(body.get("subSubcategory"));
        int hourlyRate = parseIntOrDefault(body.get("hourlyRateUsd"), 60);

        if (name.length() < 2) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Full name must be at least 2 characters.");
        }
        if (!EMAIL_PATTERN.matcher(email).matches()) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Enter a valid email address.");
        }
        if (password.length() < 6) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Password must be at least 6 characters.");
        }
        if (!"CLIENT".equals(role) && !"CONSULTANT".equals(role)) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Role must be CLIENT or CONSULTANT.");
        }
        if (country.length() < 2) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Country is required for billing currency.");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "An account with this email already exists.");
        }

        UserEntity newUser = new UserEntity();
        newUser.setId("usr_" + UUID.randomUUID().toString().substring(0, 8));
        newUser.setName(name);
        newUser.setEmail(email);
        newUser.setPasswordHash(passwordEncoder.encode(password));
        newUser.setRole(role);
        newUser.setCountry(country);
        newUser.setCity(city.isEmpty() ? "Remote" : city);
        if ("CLIENT".equals(role)) {
            newUser.setCompanyName(companyName.isEmpty() ? name : companyName);
            newUser.setClientPlan("CLIENT_FREE");
        }
        newUser.setCompanyVerified(false);
        newUser.setPlanBillingCycle("MONTHLY");
        newUser.setPlanExpiresAt(LocalDateTime.now().plusDays(365));
        newUser.setCreatedAt(LocalDateTime.now());
        userRepository.save(newUser);

        Map<String, Object> consultantProfileDto = null;
        if ("CONSULTANT".equals(role)) {
            List<CategoryEntity> allCats = categoryRepository.findAll();
            CategoryEntity chosenCat = allCats.stream()
                    .filter(c -> c.getName().equalsIgnoreCase(subcategory))
                    .findFirst()
                    .orElse(allCats.isEmpty() ? null : allCats.get(0));
            String resolvedSub = chosenCat != null ? chosenCat.getName() : (subcategory.isEmpty() ? "Java" : subcategory);
            List<String> subSubs = chosenCat != null ? rules.splitCsv(chosenCat.getSubSubcategoriesCsv()) : List.of("Spring Boot");
            String resolvedSubSub = !subSubcategory.isEmpty() && subSubs.contains(subSubcategory)
                    ? subSubcategory
                    : (subSubs.isEmpty() ? "Advisory" : subSubs.get(0));

            int rate = hourlyRate > 0 ? hourlyRate : 60;
            ConsultantEntity con = new ConsultantEntity();
            con.setId("con_" + UUID.randomUUID().toString().substring(0, 8));
            con.setUserId(newUser.getId());
            con.setName(newUser.getName());
            con.setHeadline(resolvedSubSub + " Technical Consultant");
            con.setBio("Newly registered technical consultant available for advisory and architecture reviews.");
            con.setAvatarUrl("");
            con.setPrimaryCategory("Consultants");
            con.setSubcategory(resolvedSub);
            con.setSubSubcategory(resolvedSubSub);
            con.setSkillsCsv(resolvedSubSub + "," + resolvedSub);
            con.setProgrammingLanguagesCsv("Java".equalsIgnoreCase(resolvedSub) ? "Java" : "JavaScript");
            con.setLanguagesSpokenCsv("English");
            con.setLocation(newUser.getCity() + ", " + newUser.getCountry());
            con.setCountry(newUser.getCountry());
            con.setWorkingHours("09:00-18:00");
            con.setTimezone("UTC");
            con.setHourlyRateUsd(rate);
            con.setBudgetBracket(rules.determineBudgetBracket(rate));
            con.setSession30FeeUsd(Math.max(15, (int) Math.round(rate * 0.55)));
            con.setSession60FeeUsd(rate);
            con.setAvailability("Available Now");
            con.setTier("STANDARD");
            con.setFeaturedAddon(false);
            con.setCompletedProjects(0);
            con.setPlanBillingCycle("MONTHLY");
            con.setPlanExpiresAt(LocalDateTime.now().plusDays(365));
            con.setCreatedAt(LocalDateTime.now());
            consultantRepository.save(con);
            consultantProfileDto = rules.enrichConsultant(con);
        }

        String token = jwtService.signToken(newUser.getId(), newUser.getRole(), newUser.getEmail());
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("token", token);
        response.put("user", rules.toUserDto(newUser));
        response.put("consultantProfile", consultantProfileDto);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody(required = false) Map<String, Object> body) {
        if (body == null) body = Map.of();
        String email = stringVal(body.get("email"));
        String password = body.get("password") != null ? String.valueOf(body.get("password")) : "";

        if (email.isEmpty() || password.isEmpty()) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Email and password are required.");
        }

        UserEntity user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email or password."));

        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new BusinessRuleException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email or password.");
        }

        String token = jwtService.signToken(user.getId(), user.getRole(), user.getEmail());
        Optional<ConsultantEntity> con = consultantRepository.findByUserId(user.getId());

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("token", token);
        res.put("user", rules.toUserDto(user));
        res.put("consultantProfile", con.map(rules::enrichConsultant).orElse(null));
        return res;
    }

    @GetMapping("/sample-accounts")
    public Map<String, Object> sampleAccounts() {
        List<Map<String, Object>> clients = userRepository.findByRole("CLIENT").stream()
                .filter(u -> u.getId().startsWith("usr_cli_"))
                .map(u -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", u.getId());
                    m.put("name", u.getName());
                    m.put("companyName", u.getCompanyName());
                    m.put("plan", u.getClientPlan());
                    m.put("country", u.getCountry());
                    return m;
                }).toList();

        List<Map<String, Object>> consultants = consultantRepository.findAll().stream()
                .filter(c -> c.getUserId().startsWith("usr_con_"))
                .map(c -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", c.getUserId());
                    m.put("consultantId", c.getId());
                    m.put("name", c.getName());
                    m.put("tier", c.getTier());
                    m.put("country", c.getCountry());
                    return m;
                }).toList();

        return Map.of("clients", clients, "consultants", consultants);
    }

    @PostMapping("/demo-login")
    public Map<String, Object> demoLogin(@RequestBody(required = false) Map<String, Object> body) {
        if (!demoLoginEnabled) {
            throw new BusinessRuleException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Sample account quick-login is disabled.");
        }
        String userId = body != null ? stringVal(body.get("userId")) : "";
        UserEntity user = userRepository.findById(userId)
                .filter(u -> "CLIENT".equals(u.getRole()) || "CONSULTANT".equals(u.getRole()))
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Sample account not found."));

        String token = jwtService.signToken(user.getId(), user.getRole(), user.getEmail());
        Optional<ConsultantEntity> con = consultantRepository.findByUserId(user.getId());

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("token", token);
        res.put("user", rules.toUserDto(user));
        res.put("consultantProfile", con.map(rules::enrichConsultant).orElse(null));
        return res;
    }

    @GetMapping("/me")
    public Map<String, Object> me(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof JwtService.TokenClaims claims)) {
            throw new BusinessRuleException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Authentication is required.");
        }
        if ("ADMIN".equals(claims.role())) {
            Map<String, Object> res = new LinkedHashMap<>();
            res.put("user", Map.of(
                    "id", ADMIN_USER_ID,
                    "name", "Directory Administrator",
                    "email", "admin@techbridge.directory",
                    "role", "ADMIN",
                    "country", "Global",
                    "city", "Operations"
            ));
            res.put("consultantProfile", null);
            return res;
        }
        UserEntity user = userRepository.findById(claims.userId())
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "Account no longer exists."));
        Optional<ConsultantEntity> con = consultantRepository.findByUserId(user.getId());

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("user", rules.toUserDto(user));
        res.put("consultantProfile", con.map(rules::enrichConsultant).orElse(null));
        return res;
    }

    private String stringVal(Object v) {
        return v == null ? "" : String.valueOf(v).trim();
    }

    private int parseIntOrDefault(Object v, int fallback) {
        if (v == null) return fallback;
        try {
            return Integer.parseInt(String.valueOf(v));
        } catch (NumberFormatException ex) {
            return fallback;
        }
    }
}
