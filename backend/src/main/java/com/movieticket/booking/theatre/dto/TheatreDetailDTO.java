package com.movieticket.booking.theatre.dto;

import com.movieticket.booking.screen.dto.ScreenSummaryDTO;
import java.util.List;

public record TheatreDetailDTO(
        Long theatreId,
        String name,
        String city,
        String address,
        List<ScreenSummaryDTO> screens
) {
}
