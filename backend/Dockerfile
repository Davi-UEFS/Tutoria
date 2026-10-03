# Estágio 1: Build (Compilação)
FROM maven:3.9.6-eclipse-temurin-21-alpine AS builder
WORKDIR /build

# Copia o pom.xml primeiro para aproveitar o cache de dependências do Docker
COPY pom.xml .
# Descarrega as dependências offline (acelera builds subsequentes)
RUN mvn dependency:go-offline -B

# Copia o código-fonte e compila o projeto ignorando os testes (que já correram no CI)
COPY src ./src
RUN mvn clean package -DskipTests

# Estágio 2: Run (Execução)
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Cria um utilizador não-root por questões de segurança
RUN addgroup -S spring && adduser -S spring -G spring
USER spring:spring

# Copia apenas o ficheiro .jar gerado no estágio anterior
COPY --from=builder /build/target/*.jar app.jar

# Expõe a porta que a aplicação vai utilizar
EXPOSE 8080

# Comando para iniciar a aplicação Spring Boot
ENTRYPOINT ["java", "-jar", "app.jar"]
