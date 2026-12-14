package com.movieticket.booking.screen.repository;

import com.movieticket.booking.screen.entity.Screen;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ScreenRepository extends JpaRepository<Screen, Long> {
    List<Screen> findByTheatreIdOrderByNameAsc(Long theatreId);
}
