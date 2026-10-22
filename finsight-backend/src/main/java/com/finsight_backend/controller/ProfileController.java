package com.finsight_backend.controller;

import com.finsight_backend.dto.ProfileRequest;
import com.finsight_backend.dto.ProfileResponse;
import com.finsight_backend.service.ProfileService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {
    private final ProfileService profiles;

    public ProfileController(ProfileService profiles) { this.profiles = profiles; }

    @GetMapping
    public ProfileResponse getProfile() { return profiles.getProfile(); }

    @PutMapping
    public ProfileResponse updateProfile(@Valid @RequestBody ProfileRequest request) {
        return profiles.updateProfile(request);
    }
}
