import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const instance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 1000,
});

export const fetchData = async (endpoint = '/appointments',data = null) => {
  try {
    let response;
    if(data){
        response = await instance.post(endpoint,data);
    }else{
        response = await instance.get(endpoint);
    }
    return [response.data];
  } catch (error) {
    console.error('Error fetching data: ', error);
    throw error;
  }
};
