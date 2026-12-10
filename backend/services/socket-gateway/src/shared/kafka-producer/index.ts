import { Kafka, logLevel, Producer } from "kafkajs";
import { logger } from "../utils/winston-logger";

const kafka = new Kafka({
    clientId: "ProdX",
    brokers: [process.env.KAFKA_BROKER || "localhost:9092"],
    logLevel: logLevel.ERROR
})

let producer: Producer | null = null;
let isConnected: boolean = false;
// const producer = kafka.producer();
const connectProducer = async (retries = 5) => {

    while (retries > 0) {
        try {
            if (isConnected) return;

            producer = kafka.producer();

            await producer.connect();
            isConnected = true;
            logger.info("✅ Kafka Producer is connected !");
            return;
        } catch (err) {
            retries--;
            logger.error("❌ kafka connection producer failed ,", retries, "left");
            await new Promise((resolve) => setTimeout(resolve, 2000));

        }
        console.error("❌ Kafka connection failed after all retries. Exiting.");
        process.exit(1);
    }
}


export const emitEvent =
    // ? Here classify what the event type should be , later on
    async <T extends object>(topic: string, event: T) => {
        try {
            if (!producer || !isConnected) {
                console.warn("⚠️ Failed to emit event , producer not connected , attempting to reconnect... !");
                await connectProducer();
            }
            await producer?.send({
                topic,
                messages: [
                    {
                        value: JSON.stringify(event)
                    }
                ]
            });

            console.log("Topic : " , topic , " and Event : "  , event);

        } catch (error) {
            logger.error("❌ Failed to emit event : ", { error });
        }
    }

async function disconnectProducer() {
    if (producer && isConnected) {
        try {
            await producer.disconnect();
            console.log("🟡 Kafka producer disconnected gracefully");
        } catch (err) {
            console.error("Error disconnecting Kafka producer:", err);
        }
    }
}

process.on("SIGTTIN", disconnectProducer);
process.on("SIGINT", disconnectProducer);

