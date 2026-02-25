 // ========= CONFIGURATION =========
    // ========= CONFIGURATION =========
const apiKey = "c674883a3a804f57a44165234251309";

const endpoint = (loc) =>
  `https://api.weatherapi.com/v1/current.json?key=${apiKey}&q=${encodeURIComponent(loc)}&aqi=yes`;

    // ========= DOM REFS =========
    const cityInput = document.getElementById('cityInput');
    const searchBtn = document.getElementById('searchBtn');
    const geoBtn = document.getElementById('geoBtn');

    const locationName = document.getElementById('locationName');
    const timeLocal = document.getElementById('timeLocal');
    const tempC = document.getElementById('tempC');
    const tempF = document.getElementById('tempF');
    const conditionText = document.getElementById('conditionText');
    const conditionIcon = document.getElementById('conditionIcon');
    const feelsLike = document.getElementById('feelsLike');

    const humidityChip = document.getElementById('humidityChip');
    const windChip = document.getElementById('windChip');
    const precipChip = document.getElementById('precipChip');

    const humidity = document.getElementById('humidity');
    const wind = document.getElementById('wind');
    const rainProb = document.getElementById('rainProb');
    const precip = document.getElementById('precip');
    const feels = document.getElementById('feels');

    const aqiIndex = document.getElementById('aqiIndex');
    const aqiBar = document.getElementById('aqiBar');
    const aqiDetails = document.getElementById('aqiDetails');

    const otherDetails = document.getElementById('otherDetails');

    // ========= Helpers =========
    function safeText(v){return v===undefined||v===null? '—': String(v)}

    function setTheme(condition){
      const body = document.body;
      body.classList.remove('clear','cloudy','rain','snow','thunder');
      condition = (condition||'').toLowerCase();
      if(/snow|sleet|ice/.test(condition)) body.classList.add('snow');
      else if(/thunder|storm|lightning/.test(condition)) body.classList.add('thunder');
      else if(/rain|shower|drizzle/.test(condition)) body.classList.add('rain');
      else if(/cloud|overcast/.test(condition)) body.classList.add('cloudy');
      else body.classList.add('clear');
    }

    function computeRainProbability(current){
      // NOTE: WeatherAPI current.json does not provide a chance_of_rain percent.
      // We'll use a simple heuristic (best-effort):
      // - If precip_mm > 0.1 => high (85%)
      // - If condition text mentions rain/shower/drizzle => medium (65%)
      // - Otherwise low (5%)
      const precip_mm = current.precip_mm || 0;
      const cond = (current.condition && current.condition.text || '').toLowerCase();
      if(precip_mm > 0.1) return 85;
      if(/rain|shower|drizzle|thunder/.test(cond)) return 65;
      return 5;
    }

    function aqiCategory(usEpaIndex){
      // WeatherAPI returns us-epa-index where 1=Good,2=Moderate,...
      switch(Number(usEpaIndex)){
        case 1: return {text:'Good',color:'#3ac569',pct:20}
        case 2: return {text:'Moderate',color:'#ffcf33',pct:45}
        case 3: return {text:'Unhealthy for Sensitive',color:'#ff8c42',pct:65}
        case 4: return {text:'Unhealthy',color:'#ff6b6b',pct:80}
        case 5: return {text:'Very Unhealthy',color:'#9b59b6',pct:95}
        default: return {text:'Unknown',color:'#999',pct:10}
      }
    }

    // ========= Fetching & rendering =========
    async function getWeatherFor(loc){
      if(!apiKey || apiKey === 'YOUR_API_KEY'){
        alert('Please replace YOUR_API_KEY in the script with your WeatherAPI key. You can get one from https://www.weatherapi.com/');
        return;
      }

      // show loading state
      searchBtn.disabled = true; searchBtn.textContent = 'Loading...';

      try{
        const res = await fetch(endpoint(loc));
        if(!res.ok) throw new Error('Network response was not ok: '+res.status);
        const data = await res.json();

        // parse and show
        renderWeather(data);
      }catch(err){
        console.error(err);
        alert('Could not fetch weather: '+err.message);
      }finally{
        searchBtn.disabled = false; searchBtn.textContent = 'Get Weather';
      }
    }

    function renderWeather(data){
      if(!data || !data.location || !data.current){
        alert('Received unexpected response from API');
        return;
      }

      const loc = data.location;
      const cur = data.current;

      locationName.textContent = `${loc.name}, ${loc.region ? loc.region + ', ' : ''}${loc.country}`;
      timeLocal.textContent = `Local time: ${loc.localtime}`;

      tempC.textContent = `${Math.round(cur.temp_c)}°C`;
      tempF.textContent = `${Math.round(cur.temp_f)} °F`;
      conditionText.textContent = `${cur.condition && cur.condition.text ? cur.condition.text : '—'}`;
      conditionIcon.src = cur.condition && cur.condition.icon ? 'https:'+cur.condition.icon : '';
      feelsLike.textContent = `Feels like ${cur.feelslike_c}°C`;

      humidityChip.textContent = `Humidity: ${cur.humidity}%`;
      windChip.textContent = `Wind: ${cur.wind_kph} kph`;
      precipChip.textContent = `Precip: ${cur.precip_mm} mm`;

      humidity.textContent = `${cur.humidity} %`;
      wind.textContent = `${cur.wind_kph} kph`;
      precip.textContent = `${cur.precip_mm} mm`;
      feels.textContent = `${cur.feelslike_c} °C`;

      // Rain probability heuristic
      const rainP = computeRainProbability(cur);
      rainProb.textContent = `${rainP} %`;

      // AQI handling (WeatherAPI returns current.air_quality)
      const aq = cur.air_quality || data.current.air_quality || {};
      const usIndex = aq['us-epa-index'] || aq['us-epa-index'] === 0 ? aq['us-epa-index'] : null;
      const cat = aqiCategory(usIndex);
      aqiIndex.textContent = usIndex ? `${usIndex} — ${cat.text}` : '—';
      aqiBar.style.width = cat.pct+'%';
      aqiBar.style.background = cat.color;

      // Detailed AQI pollutants (pm2_5, pm10, o3, no2, so2, co)
      const pollutants = [];
      if(aq['pm2_5'] !== undefined) pollutants.push(`PM2.5: ${Number(aq['pm2_5']).toFixed(2)}`);
      if(aq['pm10'] !== undefined) pollutants.push(`PM10: ${Number(aq['pm10']).toFixed(2)}`);
      if(aq['o3'] !== undefined) pollutants.push(`O3: ${Number(aq['o3']).toFixed(2)}`);
      if(aq['no2'] !== undefined) pollutants.push(`NO2: ${Number(aq['no2']).toFixed(2)}`);
      if(aq['so2'] !== undefined) pollutants.push(`SO2: ${Number(aq['so2']).toFixed(2)}`);
      if(aq['co'] !== undefined) pollutants.push(`CO: ${Number(aq['co']).toFixed(2)}`);

      aqiDetails.textContent = pollutants.length ? pollutants.join(' • ') : 'No air quality details available.';

      // Other details
      const other = [];
      other.push(`UV index: ${cur.uv}`);
      other.push(`Visibility: ${cur.vis_km} km`);
      other.push(`Pressure: ${cur.pressure_mb} mb`);
      other.push(`Cloud cover: ${cur.cloud}%`);
      otherDetails.textContent = other.join(' • ');

      // Theme change based on condition
      setTheme(cur.condition && cur.condition.text);
    }

    // ========= Events =========
    searchBtn.addEventListener('click', ()=> getWeatherFor(cityInput.value.trim() || cityInput.placeholder));
    cityInput.addEventListener('keydown', (e)=>{ if(e.key === 'Enter') searchBtn.click(); });

    geoBtn.addEventListener('click', ()=>{
      if(!navigator.geolocation){alert('Geolocation not supported by your browser');return}
      navigator.geolocation.getCurrentPosition((pos)=>{
        const lat = pos.coords.latitude; const lon = pos.coords.longitude;
        cityInput.value = `${lat},${lon}`;
        getWeatherFor(`${lat},${lon}`);
      },(err)=>{alert('Could not get location: '+err.message)});
    });

    // initial fetch
    getWeatherFor(cityInput.value);

    // ========= End =========