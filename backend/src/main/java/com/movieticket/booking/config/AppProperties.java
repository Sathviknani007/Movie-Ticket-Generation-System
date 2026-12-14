package com.movieticket.booking.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private String baseUrl = "http://localhost:8080";
    private String frontendOrigin = "http://localhost:5173";
    private final Jwt jwt = new Jwt();
    private final Tmdb tmdb = new Tmdb();
    private final Payment payment = new Payment();
    private final Booking booking = new Booking();
    private final Mail mail = new Mail();

    public String getBaseUrl() { return baseUrl; }
    public void setBaseUrl(String baseUrl) { this.baseUrl = baseUrl; }
    public String getFrontendOrigin() { return frontendOrigin; }
    public void setFrontendOrigin(String frontendOrigin) { this.frontendOrigin = frontendOrigin; }
    public Jwt getJwt() { return jwt; }
    public Tmdb getTmdb() { return tmdb; }
    public Payment getPayment() { return payment; }
    public Booking getBooking() { return booking; }
    public Mail getMail() { return mail; }

    public static class Jwt {
        private String secret;
        private long expirationMs = 86400000L;
        private String cookieName = "mtb_auth_token";
        private boolean cookieSecure = false;
        private String cookieSameSite = "Lax";

        public String getSecret() { return secret; }
        public void setSecret(String secret) { this.secret = secret; }
        public long getExpirationMs() { return expirationMs; }
        public void setExpirationMs(long expirationMs) { this.expirationMs = expirationMs; }
        public String getCookieName() { return cookieName; }
        public void setCookieName(String cookieName) { this.cookieName = cookieName; }
        public boolean isCookieSecure() { return cookieSecure; }
        public void setCookieSecure(boolean cookieSecure) { this.cookieSecure = cookieSecure; }
        public String getCookieSameSite() { return cookieSameSite; }
        public void setCookieSameSite(String cookieSameSite) { this.cookieSameSite = cookieSameSite; }
    }

    public static class Tmdb {
        private String apiKey;
        private String accessToken;
        private String baseUrl = "https://api.themoviedb.org/3";
        private String imageBaseUrl = "https://image.tmdb.org/t/p";
        private int connectTimeoutMs = 5000;
        private int readTimeoutMs = 10000;

        public String getApiKey() { return apiKey; }
        public void setApiKey(String apiKey) { this.apiKey = apiKey; }
        public String getAccessToken() { return accessToken; }
        public void setAccessToken(String accessToken) { this.accessToken = accessToken; }
        public String getBaseUrl() { return baseUrl; }
        public void setBaseUrl(String baseUrl) { this.baseUrl = baseUrl; }
        public String getImageBaseUrl() { return imageBaseUrl; }
        public void setImageBaseUrl(String imageBaseUrl) { this.imageBaseUrl = imageBaseUrl; }
        public int getConnectTimeoutMs() { return connectTimeoutMs; }
        public void setConnectTimeoutMs(int connectTimeoutMs) { this.connectTimeoutMs = connectTimeoutMs; }
        public int getReadTimeoutMs() { return readTimeoutMs; }
        public void setReadTimeoutMs(int readTimeoutMs) { this.readTimeoutMs = readTimeoutMs; }
    }

    public static class Payment {
        private String currency = "INR";

        public String getCurrency() { return currency; }
        public void setCurrency(String currency) { this.currency = currency; }
    }

    public static class Booking {
        private int expiryMinutes = 10;
        private int cancellationCutoffHours = 2;
        private int maxSeatsPerBooking = 10;

        public int getExpiryMinutes() { return expiryMinutes; }
        public void setExpiryMinutes(int expiryMinutes) { this.expiryMinutes = expiryMinutes; }
        public int getCancellationCutoffHours() { return cancellationCutoffHours; }
        public void setCancellationCutoffHours(int cancellationCutoffHours) { this.cancellationCutoffHours = cancellationCutoffHours; }
        public int getMaxSeatsPerBooking() { return maxSeatsPerBooking; }
        public void setMaxSeatsPerBooking(int maxSeatsPerBooking) { this.maxSeatsPerBooking = maxSeatsPerBooking; }
    }

    public static class Mail {
        private String from = "no-reply@movieticket.local";
        private boolean enabled = true;

        public String getFrom() { return from; }
        public void setFrom(String from) { this.from = from; }
        public boolean isEnabled() { return enabled; }
        public void setEnabled(boolean enabled) { this.enabled = enabled; }
    }
}
