package com.movieticket.booking.show.service;

import com.movieticket.booking.common.exception.ResourceNotFoundException;
import com.movieticket.booking.show.dto.ShowSeatDTO;
import com.movieticket.booking.show.dto.ShowSeatsLayoutDTO;
import com.movieticket.booking.show.dto.ShowSummaryDTO;
import com.movieticket.booking.show.entity.Show;
import com.movieticket.booking.show.entity.ShowSeat;
import com.movieticket.booking.show.entity.ShowSeatStatus;
import com.movieticket.booking.show.entity.ShowStatus;
import com.movieticket.booking.show.repository.ShowRepository;
import com.movieticket.booking.show.repository.ShowSeatRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;

@Service
public class ShowService {

    private final ShowRepository showRepository;
    private final ShowSeatRepository showSeatRepository;

    public ShowService(ShowRepository showRepository, ShowSeatRepository showSeatRepository) {
        this.showRepository = showRepository;
        this.showSeatRepository = showSeatRepository;
    }

    @Transactional(readOnly = true)
    public List<ShowSummaryDTO> getUpcomingShows(Long tmdbMovieId, Long theatreId, String city) {
        List<Show> shows = showRepository.findUpcomingShows(
                ShowStatus.ACTIVE, OffsetDateTime.now(), tmdbMovieId, theatreId, city);
        return shows.stream().map(this::toShowSummary).toList();
    }

    @Transactional(readOnly = true)
    public ShowSummaryDTO getShowDetails(Long showId) {
        Show show = showRepository.findById(showId)
                .orElseThrow(() -> new ResourceNotFoundException("Show not found"));
        return toShowSummary(show);
    }

    @Transactional(readOnly = true)
    public ShowSeatsLayoutDTO getShowSeats(Long showId) {
        Show show = showRepository.findById(showId)
                .orElseThrow(() -> new ResourceNotFoundException("Show not found"));

        OffsetDateTime now = OffsetDateTime.now();
        List<ShowSeatDTO> seats = showSeatRepository.findByShowIdWithSeat(showId).stream()
                .map(ss -> toShowSeatDTO(ss, now))
                .toList();

        return new ShowSeatsLayoutDTO(
                show.getId(),
                show.getMovieTitle(),
                show.getScreen().getTheatre().getName(),
                show.getScreen().getName(),
                show.getShowTime(),
                seats
        );
    }

    private ShowSummaryDTO toShowSummary(Show show) {
        long availableSeats = showSeatRepository.countByShowIdAndStatus(show.getId(), ShowSeatStatus.AVAILABLE);
        return new ShowSummaryDTO(
                show.getId(),
                show.getTmdbMovieId(),
                show.getMovieTitle(),
                show.getPosterUrl(),
                show.getLanguage(),
                show.getShowTime(),
                show.getEndTime(),
                show.getBasePrice(),
                show.getStatus().name(),
                show.getScreen().getTheatre().getId(),
                show.getScreen().getTheatre().getName(),
                show.getScreen().getTheatre().getCity(),
                show.getScreen().getId(),
                show.getScreen().getName(),
                availableSeats
        );
    }

    private ShowSeatDTO toShowSeatDTO(ShowSeat ss, OffsetDateTime now) {
        ShowSeatStatus effectiveStatus = ss.getStatus();
        if (effectiveStatus == ShowSeatStatus.LOCKED
                && ss.getLockedUntil() != null
                && ss.getLockedUntil().isBefore(now)) {
            effectiveStatus = ShowSeatStatus.AVAILABLE;
        }
        return new ShowSeatDTO(
                ss.getId(),
                ss.getSeat().getId(),
                ss.getSeat().getSeatRow(),
                ss.getSeat().getSeatNumber(),
                ss.getSeat().getSeatCode(),
                ss.getSeat().getSeatType().name(),
                ss.getPrice(),
                effectiveStatus.name()
        );
    }
}
