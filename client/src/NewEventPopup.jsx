import {useState} from 'react';
import { fetchData } from './apiHandler';

export default function NewEventPopup({closeFunction,dateTime}){
        const [formData, setFormData] = useState({}); 
        function handleChange(e) {
            const name = e.target.name;
            const value = e.target.value;
            setFormData(values=>({...values, [name]:value}));
        }
        function dateChange(e){
            console.log(e.target.value);
            formData.startDate = e.target.value;
        }
        async function handleSubmit(e){
            e.preventDefault();
            try{
                formData.summary = formData.type+" "+formData.name;
                await fetchData('/add',formData);
                setTimeout(function() {
                    window.location.reload();
                }, 250);
            }catch(err){
                console.error(err);
                alert('si è verificato un errore');
            }
        }
        formData.worker = 'Federico';
        formData.type = 'Piega';
        let start = dateTime.toInstant();
        start = new Date(start.epochMilliseconds);
        let dateString = start.toISOString();
        formData.startDate = dateString.slice(0,10);
        formData.startTime = start.toLocaleTimeString();
        let end = dateTime.add({hours:1});
        end = new Date(end.epochMilliseconds);
        formData.endTime = end.toLocaleTimeString();

    return(
        <>
            <h1 className='cardTitle'>Nuovo appuntamento</h1>
            <form className='changeAppointment' onSubmit={handleSubmit}>
                <div className='people'>
                    <label className='formLabel'>
                        Cliente:
                        <input required className='formInput' type="text" name="name" onChange={handleChange}/>
                    </label>
                    <label className='formLabel'>
                        Telefono:
                        <input required className='formInput' type="tel" name="phone" onChange={handleChange} pattern="[0-9]{10}"/>
                    </label>
                    <label className='formLabel'>
                        Gestito da:
                        <input required className='formInput' type="text" name="worker" defaultValue={formData.worker} onChange={handleChange}/>
                    </label>
                </div>
                <label className='formLabel'>
                    Cosa:
                    <input required className='formInput' type="text" name="type" defaultValue={formData.type} onChange={handleChange}/>
                </label>
                <label className='formLabel'>
                    Giorno:
                    <input required className='formInput' type="date" name="date" defaultValue={formData.startDate} onChange={dateChange}/>
                </label>
                <div className='timeSelection'>
                    <label className='formLabel'>
                        Dalle:
                        <input required className='formInput' type="time" name="startTime" defaultValue={formData.startTime} onChange={handleChange}/>
                    </label>
                    <label className='formLabel'>
                        Alle:
                        <input required className='formInput' type="time" name="endTime" defaultValue={formData.endTime} onChange={handleChange}/>
                    </label>
                </div>
                <button className='submitButton' type="submit">Crea</button>
            </form>
        </>
    )
}