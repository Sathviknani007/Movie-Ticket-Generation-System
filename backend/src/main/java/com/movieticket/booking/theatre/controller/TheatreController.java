package com.movieticket.booking.theatre.controller;

import com.movieticket.booking.common.response.ApiResponse;
import com.movieticket.booking.theatre.dto.TheatreDetailDTO;
import com.movieticket.booking.theatre.dto.TheatreSummaryDTO;
import com.movieticket.booking.theatre.service.TheatreService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/theatres")
@Tag(name = "Theatres", description = "Theatre and screen browsing endpoints")
public class TheatreController {

    private final TheatreService theatreService;

    public TheatreController(TheatreService theatreService) {
        this.theatreService = theatreService;
    }

    @GetMapping
    @Operation(summary = "List theatres, optionally filtered by city")
    public ResponseEntity<ApiResponse<List<TheatreSummaryDTO>>> listTheatres(
            @RequestParam(required = false) String city
    ) {
        return ResponseEntity.ok(ApiResponse.ok(theatreService.getTheatres(city)));
    }

    @GetMapping("/{theatreId}")
    @Operation(summary = "Get theatre details including screens")
    public ResponseEntity<ApiResponse<TheatreDetailDTO>> getTheatreDetails(@PathVariable Long theatreId) {
        return ResponseEntity.ok(ApiResponse.ok(theatreService.getTheatreDetails(theatreId)));
    }
}
