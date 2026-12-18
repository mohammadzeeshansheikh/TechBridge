package com.techbridge.directory.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Date;

@Service
public class JwtService {

    public record TokenClaims(String userId, String role, String email) {}

    private final SecretKey signingKey;

    public JwtService(@Value("${app.jwt.secret:}") String configuredSecret) {
        byte[] keyBytes;
        if (configuredSecret != null && !configuredSecret.isBlank()) {
            byte[] raw = configuredSecret.getBytes(StandardCharsets.UTF_8);
            if (raw.length >= 32) {
                keyBytes = raw;
            } else {
                keyBytes = sha256(raw);
            }
        } else {
            keyBytes = new byte[32];
            new SecureRandom().nextBytes(keyBytes);
        }
        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
    }

    public String signToken(String userId, String role, String email) {
        Instant now = Instant.now();
        Instant exp = now.plusSeconds(43200); // 12 hours
        return Jwts.builder()
                .subject(userId)
                .claim("role", role)
                .claim("email", email)
                .issuedAt(Date.from(now))
                .expiration(Date.from(exp))
                .signWith(signingKey)
                .compact();
    }

    public TokenClaims verifyToken(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
        return new TokenClaims(
                claims.getSubject(),
                claims.get("role", String.class),
                claims.get("email", String.class)
        );
    }

    private byte[] sha256(byte[] input) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(input);
        } catch (Exception ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }
}
