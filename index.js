const express = require("express");
const dotenv = require("dotenv");
const axios = require("axios");
const redis = require("redis");

dotenv.config();
const client = redis.createClient();
client.on("error", (error) => console.log("Redis Client Error", error));

const PORT = process.env.PORT || 3001;
const API_KEY = process.env.API_KEY;

const app = express();

app.use(express.json());

const getWeatherData = async (req, res) => {
    const { location } = req.params;
    try {
        const response = await axios.get(
            `https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/${location}?unitGroup=us&key=${API_KEY}`
        );
        const data = await response.data;
        await client.set(location, JSON.stringify(data));
        console.log("data was cached");
        res.json(data);
    } catch (error) {
        console.error("Error fetching weather data:", error);
        res.status(500).json({ error: "Error fetching weather data" });
    }
};

const cache = async (req, res, next) => {
    const { location } = req.params;
    try {
        const data = await client.get(location);
        if (data !== null) {
            console.log("In cache");
            res.json(JSON.parse(data));
        } else {
            console.log("Not in cache");
            next();
        }
    } catch (err) {
        console.error("Redis error:", err);
        next();
    }
};

app.get("/:location", cache, getWeatherData);

const startServer = async () => {
    try {
        await client.connect();
        app.listen(PORT, () => {
            console.log(`Server is running on port: ${PORT}`);
        });
    } catch (error) {
        console.error(`Could not start server: ${error}`);
    }
};
startServer();
