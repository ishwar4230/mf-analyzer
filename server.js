const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 5000;

// Get all mutual funds
app.get("/api/mfs", async (req, res) => {
    try {
        const apiRes = await fetch("https://api.mfapi.in/mf");
        const data = await apiRes.json();
        const data_ = data.slice(0,50);
        res.status(200).json(data_);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get NAV data for multiple funds
app.get("/api/nav", async (req, res) => {
    try {
        const { codes, start, end } = req.query;

        if (!codes || !start || !end) {
            return res.status(400).json({ error: "Missing params" });
        }

        const codeList = codes.split(",");

        const navData = await Promise.all(
            codeList.map(async code => {
                const navRes = await fetch(
                    `https://api.mfapi.in/mf/${code}?startDate=${start}&endDate=${end}`
                );
                const nav = await navRes.json();

                return {
                    schemeCode: code,
                    navSeries: nav.data || []
                };
            })
        );

        res.status(200).json(navData);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get("/api/search-mf", async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.length < 2) {
      return res.json([]);
    }

    const searchRes = await fetch(`https://api.mfapi.in/mf/search?q=${q}`);
    const searchData = await searchRes.json();
    const searchData_ = searchData.slice(0,20);
    res.status(200).json(searchData_);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Search failed" });
  }
});

const uiPath = path.join(__dirname, "ui", "build");

app.use(express.static(uiPath));

app.get("/*splat", (req, res) => {
  res.sendFile(path.join(uiPath, "index.html"));
});


app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
