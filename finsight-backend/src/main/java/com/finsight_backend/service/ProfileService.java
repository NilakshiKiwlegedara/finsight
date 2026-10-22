package com.finsight_backend.service;

import com.finsight_backend.dto.ProfileRequest;
import com.finsight_backend.dto.ProfileResponse;
import com.finsight_backend.entity.User;
import com.finsight_backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProfileService {
    private final CurrentUserService currentUserService;
    private final UserRepository users;

    public ProfileService(CurrentUserService currentUserService, UserRepository users) {
        this.currentUserService = currentUserService;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public ProfileResponse getProfile() {
        return response(currentUserService.getCurrentUser());
    }

    @Transactional
    public ProfileResponse updateProfile(ProfileRequest request) {
        User user = currentUserService.getCurrentUser();
        user.setName(request.name().trim());
        return response(users.save(user));
    }

    private ProfileResponse response(User user) {
        return new ProfileResponse(user.getName(), user.getEmail());
    }
}
