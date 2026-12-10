import { Kafka , logLevel } from "kafkajs";

export const kafka = new Kafka({
    clientId:"notification-service" , 
    brokers: [process.env.KAFKA_BROKER || "localhost:9092"],
    logLevel:logLevel.ERROR
})