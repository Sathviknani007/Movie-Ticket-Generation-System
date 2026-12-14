package com.movieticket.booking.theatre.service;

import com.movieticket.booking.common.exception.ResourceNotFoundException;
import com.movieticket.booking.screen.dto.ScreenSummaryDTO;
import com.movieticket.booking.screen.repository.ScreenRepository;
import com.movieticket.booking.theatre.dto.TheatreDetailDTO;
import com.movieticket.booking.theatre.dto.TheatreSummaryDTO;
import com.movieticket.booking.theatre.entity.Theatre;
import com.movieticket.booking.theatre.repository.TheatreRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;

@Service
public class TheatreService {

    private final TheatreRepository theatreRepository;
    private final ScreenRepository screenRepository;

    public TheatreService(TheatreRepository theatreRepository, ScreenRepository screenRepository) {
        this.theatreRepository = theatreRepository;
        this.screenRepository = screenRepository;
    }

    @Transactional(readOnly = true)
    public List<TheatreSummaryDTO> getTheatres(String city) {
        List<Theatre> theatres = StringUtils.hasText(city)
                ? theatreRepository.findByCityIgnoreCaseOrderByNameAsc(city.trim())
                : theatreRepository.findAllByOrderByCityAscNameAsc();
        return theatres.stream()
                .map(t -> new TheatreSummaryDTO(t.getId(), t.getName(), t.getCity(), t.getAddress()))
                .toList();
    }

    @Transactional(readOnly = true)
    public TheatreDetailDTO getTheatreDetails(Long theatreId) {
        Theatre theatre = theatreRepository.findById(theatreId)
                .orElseThrow(() -> new ResourceNotFoundException("Theatre not found"));

        List<ScreenSummaryDTO> screens = screenRepository.findByTheatreIdOrderByNameAsc(theatreId).stream()
                .map(s -> new ScreenSummaryDTO(s.getId(), s.getName(), s.getTotalSeats()))
                .toList();

        return new TheatreDetailDTO(
                theatre.getId(),
                theatre.getName(),
                theatre.getCity(),
                theatre.getAddress(),
                screens
        );
    }
}
