"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const fake_data_1 = require("./fake-data");
const app = (0, express_1.default)();
const PORT = 4000;
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.get('/api/apartments', (req, res) => {
    const { city, minPrice, maxPrice, propertyType, furnished, petsAllowed } = req.query;
    let results = fake_data_1.apartments.filter((a) => a.isActive);
    if (city && typeof city === 'string') {
        const c = city.toLowerCase();
        results = results.filter((a) => a.city.toLowerCase().includes(c));
    }
    if (minPrice) {
        const p = Number(minPrice);
        if (!Number.isNaN(p)) {
            results = results.filter((a) => a.monthlyRentEUR >= p);
        }
    }
    if (maxPrice) {
        const p = Number(maxPrice);
        if (!Number.isNaN(p)) {
            results = results.filter((a) => a.monthlyRentEUR <= p);
        }
    }
    if (propertyType && typeof propertyType === 'string') {
        results = results.filter((a) => a.propertyType === propertyType);
    }
    if (typeof furnished === 'string') {
        if (furnished === 'true')
            results = results.filter((a) => a.furnished);
        if (furnished === 'false')
            results = results.filter((a) => !a.furnished);
    }
    if (typeof petsAllowed === 'string') {
        if (petsAllowed === 'true')
            results = results.filter((a) => a.petsAllowed);
        if (petsAllowed === 'false')
            results = results.filter((a) => !a.petsAllowed);
    }
    res.json(results);
});
app.listen(PORT, () => {
    console.log(`API server listening on http://localhost:${PORT}`);
});
