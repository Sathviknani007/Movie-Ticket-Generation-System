package com.movieticket.booking.show.service;

import com.movieticket.booking.common.exception.ResourceNotFoundException;
import com.movieticket.booking.screen.entity.Screen;
import com.movieticket.booking.screen.repository.ScreenRepository;
import com.movieticket.booking.seat.entity.Seat;
import com.movieticket.booking.seat.repository.SeatRepository;
import com.movieticket.booking.show.dto.ShowSeatDTO;
import com.movieticket.booking.show.dto.ShowSeatsLayoutDTO;
import com.movieticket.booking.show.dto.ShowSummaryDTO;
import com.movieticket.booking.show.entity.Show;
import com.movieticket.booking.show.entity.ShowSeat;
import com.movieticket.booking.show.entity.ShowSeatStatus;
import com.movieticket.booking.show.entity.ShowStatus;
import com.movieticket.booking.show.repository.ShowRepository;
import com.movieticket.booking.show.repository.ShowSeatRepository;
import com.movieticket.booking.tmdb.client.TmdbClient;
import com.movieticket.booking.tmdb.dto.TmdbMovieDTO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class ShowService {

    private static final Logger log = LoggerFactory.getLogger(ShowService.class);
    private static final String TMDB_POSTER_BASE = "https://image.tmdb.org/t/p/w500";
    private static final Map<String, String> LANGUAGE_NAMES = Map.of(
            "en", "English",
            "hi", "Hindi",
            "te", "Telugu",
            "ta", "Tamil",
            "kn", "Kannada",
            "ml", "Malayalam",
            "ja", "Japanese",
            "ko", "Korean",
            "es", "Spanish",
            "fr", "French"
    );

    private final ShowRepository showRepository;
    private final ShowSeatRepository showSeatRepository;
    private final ScreenRepository screenRepository;
    private final SeatRepository seatRepository;
    private final TmdbClient tmdbClient;

    public ShowService(
            ShowRepository showRepository,
            ShowSeatRepository showSeatRepository,
            ScreenRepository screenRepository,
            SeatRepository seatRepository,
            TmdbClient tmdbClient
    ) {
        this.showRepository = showRepository;
        this.showSeatRepository = showSeatRepository;
        this.screenRepository = screenRepository;
        this.seatRepository = seatRepository;
        this.tmdbClient = tmdbClient;
    }

    @Transactional
    public List<ShowSummaryDTO> getUpcomingShows(Long tmdbMovieId, Long theatreId, String city) {
        OffsetDateTime now = OffsetDateTime.now();
        if (tmdbMovieId != null
                && showRepository.findUpcomingShows(ShowStatus.ACTIVE, now, tmdbMovieId, null).isEmpty()) {
            ensureShowsScheduledForMovie(tmdbMovieId, now);
        }
        List<Show> shows = StringUtils.hasText(city)
                ? showRepository.findUpcomingShowsByCity(
                        ShowStatus.ACTIVE, now, tmdbMovieId, theatreId, city.trim())
                : showRepository.findUpcomingShows(
                        ShowStatus.ACTIVE, now, tmdbMovieId, theatreId);
        return shows.stream().map(this::toShowSummary).toList();
    }

    private synchronized void ensureShowsScheduledForMovie(Long tmdbMovieId, OffsetDateTime now) {
        if (!showRepository.findUpcomingShows(ShowStatus.ACTIVE, now, tmdbMovieId, null).isEmpty()) {
            return;
        }
        TmdbMovieDTO movie;
        try {
            movie = tmdbClient.getMovieDetails(tmdbMovieId);
        } catch (Exception ex) {
            log.warn("Could not fetch TMDB movie {} for auto-scheduling shows: {}", tmdbMovieId, ex.getMessage());
            return;
        }
        if (movie == null || !StringUtils.hasText(movie.title())) {
            return;
        }

        List<Screen> screens = screenRepository.findAll();
        if (screens.isEmpty()) {
            return;
        }

        String posterUrl = StringUtils.hasText(movie.posterPath())
                ? TMDB_POSTER_BASE + movie.posterPath()
                : null;
        String language = resolveLanguage(movie);
        int runtimeMinutes = (movie.runtime() != null && movie.runtime() > 40) ? movie.runtime() : 145;
        BigDecimal basePrice = BigDecimal.valueOf(250.00).setScale(2, RoundingMode.HALF_UP);
        OffsetDateTime baseHour = now.truncatedTo(ChronoUnit.HOURS);
        int[] hourOffsets = new int[]{3, 7, 27};

        for (Screen screen : screens) {
            List<Seat> seats = seatRepository.findByScreenIdOrderBySeatRowAscSeatNumberAsc(screen.getId());
            if (seats.isEmpty()) {
                continue;
            }
            for (int i = 0; i < hourOffsets.length; i++) {
                OffsetDateTime showTime = baseHour.plusHours(hourOffsets[i] + (screen.getId() % 2));
                OffsetDateTime endTime = showTime.plusMinutes(runtimeMinutes);

                Show show = new Show();
                show.setTmdbMovieId(tmdbMovieId);
                show.setMovieTitle(movie.title());
                show.setPosterUrl(posterUrl);
                show.setLanguage(language);
                show.setScreen(screen);
                show.setShowTime(showTime);
                show.setEndTime(endTime);
                show.setBasePrice(basePrice);
                show.setStatus(ShowStatus.ACTIVE);
                Show savedShow = showRepository.save(show);

                List<ShowSeat> showSeats = new ArrayList<>(seats.size());
                for (Seat seat : seats) {
                    ShowSeat ss = new ShowSeat();
                    ss.setShow(savedShow);
                    ss.setSeat(seat);
                    ss.setPrice(basePrice.multiply(seat.getPriceMultiplier()).setScale(2, RoundingMode.HALF_UP));
                    ss.setStatus(ShowSeatStatus.AVAILABLE);
                    showSeats.add(ss);
                }
                showSeatRepository.saveAll(showSeats);
            }
        }
        log.info("Auto-scheduled shows across {} screens for TMDB movie {} ({})",
                screens.size(), tmdbMovieId, movie.title());
    }

    private String resolveLanguage(TmdbMovieDTO movie) {
        if (StringUtils.hasText(movie.originalLanguage())) {
            String mapped = LANGUAGE_NAMES.get(movie.originalLanguage().toLowerCase());
            if (mapped != null) {
                return mapped;
            }
        }
        if (movie.spokenLanguages() != null && !movie.spokenLanguages().isEmpty()) {
            String englishName = movie.spokenLanguages().get(0).englishName();
            if (StringUtils.hasText(englishName)) {
                return englishName;
            }
        }
        return "English";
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
