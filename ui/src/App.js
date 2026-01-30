import { useMemo, useState } from "react";
import { Container, MultiSelect, Button, Title, Stack } from "@mantine/core";
import { DatePickerInput } from "@mantine/dates";
import { LineChart } from "@mantine/charts";
import axios from "axios";
import dayjs from "dayjs";
import debounce from "lodash.debounce";

function App() {
  const [mfs, setMfs] = useState([]);
  const [selectedFunds, setSelectedFunds] = useState([]);
  const [dateRange, setDateRange] = useState([null, null]);
  const [chartData, setChartData] = useState([]);
  const [series, setSeries] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchFunds = async (query) => {
    if (!query || query.length < 2) return;

    try {
      setLoading(true);

      const res = await axios.get(
        "/api/search-mf",
        { params: { q: query } }
      );

      const funds = res.data.map(mf => ({
        value: mf.schemeCode.toString(),
        label: mf.schemeName
      }));

      setMfs(funds);
    } catch (err) {
      console.error("MF search failed", err);
    } finally {
      setLoading(false);
    }
  };

  const debouncedSearch = useMemo(
    () => debounce(fetchFunds, 300),
    []
  );

  const compareFunds = async () => {
    if (!selectedFunds.length || !dateRange[0] || !dateRange[1]) return;

    const start = dayjs(dateRange[0]).format("YYYY-MM-DD");
    const end = dayjs(dateRange[1]).format("YYYY-MM-DD");

    const res = await axios.get("/api/nav", {
      params: {
        codes: selectedFunds.join(","),
        start,
        end
      }
    });

    buildChart(res.data);
  };

  const buildChart = (data) => {
    const validFunds = data.filter(f => f.navSeries.length);
    if (!validFunds.length) {
        setChartData([]);
        setSeries([]);
        alert("No NAV data available for selected funds & date range");
        return;
      }
    const dates = validFunds[0].navSeries
      .map(d => d.date)
      .reverse();

    const rows = dates.map((date, i) => {
      const row = { date };

      validFunds.forEach((fund, idx) => {
        row[fund.schemeCode] = Number(
          fund.navSeries.slice().reverse()[i].nav
        );
      });

      return row;
    });

    const seriesData = validFunds.map(fund => ({
      name: fund.schemeCode,
      // color: undefined // let mantine auto assign
    }));

    setChartData(rows);
    setSeries(seriesData);
  };

  return (
    <Container size="xl" py="lg">
      <Stack spacing="md">
        <Title order={2} ta="center">
          Mutual Fund NAV Comparison
        </Title>

        <MultiSelect
          label="Search Mutual Funds"
          placeholder="Type fund name..."
          data={mfs}
          searchable
          value={selectedFunds}
          onChange={setSelectedFunds}
          onSearchChange={debouncedSearch}
          nothingFound="No matching funds"
          loading={loading}
          clearable
        />

        <DatePickerInput
          type="range"
          label="Select Date Range"
          value={dateRange}
          onChange={setDateRange}
        />

        <Button onClick={compareFunds}>
          Compare
        </Button>

        {chartData.length > 0 && (
          <LineChart
            h={400}
            data={chartData}
            dataKey="date"
            series={series}
            curveType="linear"
            withLegend
            withTooltip
            withDots={false}
          />
        )}
      </Stack>
    </Container>
  );
}

export default App;
