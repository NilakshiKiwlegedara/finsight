package com.finsight_backend;

import com.finsight_backend.config.CorsConfig;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.web.FilterChainProxy;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {"spring.config.location=classpath:/application-test.properties",
        "app.cors.allowed-origins=https://finsight.example",
        "management.endpoints.web.exposure.include=health",
        "management.endpoint.health.show-details=never",
        "management.endpoint.health.show-components=never"})
class DeploymentSecurityTests {
    @Autowired WebApplicationContext context;
    private MockMvc mvc;
    @BeforeEach
    void setup() {
        mvc = MockMvcBuilders.webAppContextSetup(context)
                .addFilters(context.getBean(FilterChainProxy.class)).build();
    }
    @Test
    void allowedFrontendCanPreflightWithoutBypassingJwt() throws Exception {
        mvc.perform(options("/api/budgets").header("Origin", "https://finsight.example")
                        .header("Access-Control-Request-Method", "PUT")
                        .header("Access-Control-Request-Headers", "Authorization,Content-Type"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "https://finsight.example"))
                .andExpect(header().doesNotExist("Access-Control-Allow-Credentials"));
        mvc.perform(get("/api/profile").header("Origin", "https://finsight.example"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("Access-Control-Allow-Origin", "https://finsight.example"));
        mvc.perform(post("/api/auth/login").header("Origin", "https://finsight.example")
                        .contentType("application/json").content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(header().string("Access-Control-Allow-Origin", "https://finsight.example"));
    }
    @Test
    void unknownOriginsAndWildcardConfigurationAreRejected() throws Exception {
        mvc.perform(options("/api/budgets").header("Origin", "https://untrusted.example")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isForbidden()).andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
        for (String origin : new String[]{"*", "", "https://*.example", "https://finsight.example/",
                "https://user:pass@finsight.example", "http://public.example"}) {
            assertThrows(IllegalArgumentException.class, () -> new CorsConfig().corsConfigurationSource(origin));
        }
    }
    @Test
    void healthIsPublicWithoutDetailsAndOtherActuatorEndpointsStayProtected() throws Exception {
        mvc.perform(get("/actuator/health")).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.components").doesNotExist())
                .andExpect(jsonPath("$.details").doesNotExist());
        mvc.perform(get("/actuator/env")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/dashboard")).andExpect(status().isUnauthorized());
    }
}
