package com.Wonderwall.tutoria;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
public class DatabaseDiagnostic {

    private final JdbcTemplate jdbcTemplate;

    public DatabaseDiagnostic(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void printDatabaseInfo() {
        Map<String, Object> result = jdbcTemplate.queryForMap("""
            SELECT
                current_database() AS banco,
                current_user AS usuario_conexao,
                current_schema() AS schema_atual,
                inet_server_addr() AS servidor,
                inet_server_port() AS porta,
                current_setting('search_path') AS search_path
        """);

        System.out.println("DATABASE_DIAGNOSTIC=" + result);
    }
}
