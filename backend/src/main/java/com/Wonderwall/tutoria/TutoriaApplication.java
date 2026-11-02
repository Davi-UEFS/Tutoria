package com.Wonderwall.tutoria;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.util.TimeZone;

@SpringBootApplication
public class TutoriaApplication {

	@Value("${APP_TIMEZONE:UTC}")
	private String appTimeZone;

	@PostConstruct
	public void init() {
		TimeZone.setDefault( TimeZone.getTimeZone(appTimeZone));
	}

	public static void main(String[] args) {
		SpringApplication.run(TutoriaApplication.class, args);
	}

}
