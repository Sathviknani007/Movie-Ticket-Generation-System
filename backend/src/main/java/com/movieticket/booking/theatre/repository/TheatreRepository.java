package com.movieticket.booking.theatre.repository;

import com.movieticket.booking.theatre.entity.Theatre;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TheatreRepository extends JpaRepository<Theatre, Long> {
    List<Theatre> findByCityIgnoreCaseOrderByNameAsc(String city);
    List<Theatre> findAllByOrderByCityAscNameAsc();
}
