package com.movieticket.booking.show.controller;

import com.movieticket.booking.common.response.ApiResponse;
import com.movieticket.booking.show.dto.ShowSeatsLayoutDTO;
import com.movieticket.booking.show.dto.ShowSummaryDTO;
import com.movieticket.booking.show.service.ShowService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/shows")
@Tag(name = "Shows & Seats", description = "Showtimes and seat availability endpoints")
public class ShowController {

    private final ShowService showService;

    public ShowController(ShowService showService) {
        this.showService = showService;
    }

    @GetMapping
    @Operation(summary = "List upcoming active shows with optional filters")
    public ResponseEntity<ApiResponse<List<ShowSummaryDTO>>> listShows(
            @RequestParam(required = false) Long tmdbMovieId,
            @RequestParam(required = false) Long theatreId,
            @RequestParam(required = false) String city
    ) {
        return ResponseEntity.ok(ApiResponse.ok(showService.getUpcomingShows(tmdbMovieId, theatreId, city)));
    }

    @GetMapping("/{showId}")
    @Operation(summary = "Get details for a specific show")
    public ResponseEntity<ApiResponse<ShowSummaryDTO>> getShow(@PathVariable Long showId) {
        return ResponseEntity.ok(ApiResponse.ok(showService.getShowDetails(showId)));
    }

    @GetMapping("/{showId}/seats")
    @Operation(summary = "Get seat layout and availability for a show")
    public ResponseEntity<ApiResponse<ShowSeatsLayoutDTO>> getShowSeats(@PathVariable Long showId) {
        return ResponseEntity.ok(ApiResponse.ok(showService.getShowSeats(showId)));
    }
}
