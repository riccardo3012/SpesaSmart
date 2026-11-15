package com.spesasmart.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data @NoArgsConstructor @AllArgsConstructor
public class RefreshTokenRequest {

    @NotBlank(message = "Il refresh token è obbligatorio")
    private String refreshToken;
}
