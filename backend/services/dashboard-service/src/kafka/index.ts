import { Kafka, logLevel } from "kafkajs";

export const kafka = new Kafka({
    clientId: "dashboard-service",
    brokers: [process.env.KAFKA_BROKER || "localhost:9092"],
    logLevel: logLevel.ERROR,
});