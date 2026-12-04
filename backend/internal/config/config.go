package config

import (
	"fmt"
	"os"
)

type Config struct {
	Environment string

	DatabaseURL        string
	DBMaxConnections   string
	DBStatementTimeout string

	RedisURL        string
	RedisMaxRetries string

	RabbitMQURL string

	JWTPrivateKey string
	JWTPublicKey  string

	JWTPrivateKeyPath string
	JWTPublicKeyPath  string

	PaymentGatewayURL    string
	PaymentGatewayAPIKey string

	// Midtrans (Sandbox default). Activated when TestMode != "true".
	MidtransServerKey    string
	MidtransClientKey    string
	MidtransIsProduction string

	// PaymentGatewayWebhookSecret is the HMAC secret for generic webhook
	// signature validation (in addition to Midtrans SHA512 formula).
	PaymentGatewayWebhookSecret string

	// TestMode enables MockPaymentAdapter + MockCaptchaService (dev/CI).
	// "true" → mock, else real provider. See main.go wiring.
	TestMode string

	// TurnstileSecretKey is the Cloudflare Turnstile siteverify secret.
	// Only used when TestMode != "true".
	TurnstileSecretKey string

	TwilioAccountSID string
	TwilioAuthToken  string
	SendgridAPIKey   string

	FrontendURL    string
	CORSOrigins    string
	TrustedProxies string

	LogLevel  string
	SentryDSN string

	CircuitBreakerInterval    string
	CircuitBreakerTimeout     string
	CircuitBreakerMaxRequests string

	ResalePlatformFeeRate string
	SystemUserUUID        string
}

func Load() (*Config, error) {
	cfg := &Config{
		Environment: os.Getenv("ENV"),

		DatabaseURL:        os.Getenv("DATABASE_URL"),
		DBMaxConnections:   os.Getenv("DB_MAX_CONNECTIONS"),
		DBStatementTimeout: os.Getenv("DB_STATEMENT_TIMEOUT"),

		RedisURL:        os.Getenv("REDIS_URL"),
		RedisMaxRetries: os.Getenv("REDIS_MAX_RETRIES"),

		RabbitMQURL: os.Getenv("RABBITMQ_URL"),

		// Inline PEM keys (legacy) — read straight from env. If empty, the
		// path-based fields below take over (see main.go wiring).
		JWTPrivateKey: os.Getenv("JWT_PRIVATE_KEY"),
		JWTPublicKey:  os.Getenv("JWT_PUBLIC_KEY"),

		JWTPrivateKeyPath: os.Getenv("JWT_PRIVATE_KEY_PATH"),
		JWTPublicKeyPath:  os.Getenv("JWT_PUBLIC_KEY_PATH"),

		PaymentGatewayURL:    os.Getenv("PAYMENT_GATEWAY_URL"),
		PaymentGatewayAPIKey: os.Getenv("PAYMENT_GATEWAY_API_KEY"),

		MidtransServerKey:           os.Getenv("MIDTRANS_SERVER_KEY"),
		MidtransClientKey:           os.Getenv("MIDTRANS_CLIENT_KEY"),
		MidtransIsProduction:        os.Getenv("MIDTRANS_IS_PRODUCTION"),
		PaymentGatewayWebhookSecret: os.Getenv("PAYMENT_GATEWAY_WEBHOOK_SECRET"),
		TestMode:                    os.Getenv("TEST_MODE"),
		TurnstileSecretKey:          os.Getenv("TURNSTILE_SECRET_KEY"),

		TwilioAccountSID: os.Getenv("TWILIO_ACCOUNT_SID"),
		TwilioAuthToken:  os.Getenv("TWILIO_AUTH_TOKEN"),
		SendgridAPIKey:   os.Getenv("SENDGRID_API_KEY"),

		FrontendURL:    os.Getenv("FRONTEND_URL"),
		CORSOrigins:    os.Getenv("CORS_ORIGINS"),
		TrustedProxies: os.Getenv("TRUSTED_PROXIES"),

		LogLevel:  os.Getenv("LOG_LEVEL"),
		SentryDSN: os.Getenv("SENTRY_DSN"),

		CircuitBreakerInterval:    os.Getenv("CIRCUIT_BREAKER_INTERVAL"),
		CircuitBreakerTimeout:     os.Getenv("CIRCUIT_BREAKER_TIMEOUT"),
		CircuitBreakerMaxRequests: os.Getenv("CIRCUIT_BREAKER_MAX_REQUESTS"),

		ResalePlatformFeeRate: getEnvOrDefault("RESALE_PLATFORM_FEE_RATE", "0.025"),
		SystemUserUUID:        os.Getenv("SYSTEM_USER_UUID"),
	}

	if cfg.LogLevel == "" {
		cfg.LogLevel = "info"
	}

	var missing []string
	if cfg.DatabaseURL == "" {
		missing = append(missing, "DATABASE_URL")
	}
	// M4 FIX: fail-fast on ALL infra URLs, not just DB. Previously missing
	// REDIS_URL / RABBITMQ_URL blew up later in main.go with less context.
	if cfg.RedisURL == "" {
		missing = append(missing, "REDIS_URL")
	}
	if cfg.RabbitMQURL == "" {
		missing = append(missing, "RABBITMQ_URL")
	}
	if cfg.JWTPrivateKey == "" && cfg.JWTPrivateKeyPath == "" {
		missing = append(missing, "JWT_PRIVATE_KEY")
	}
	if cfg.JWTPublicKey == "" && cfg.JWTPublicKeyPath == "" {
		missing = append(missing, "JWT_PUBLIC_KEY")
	}
	if len(missing) > 0 {
		return nil, fmt.Errorf("missing required environment variables: %v", missing)
	}

	return cfg, nil
}

func getEnvOrDefault(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
