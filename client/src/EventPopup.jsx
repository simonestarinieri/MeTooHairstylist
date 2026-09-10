import {useEffect, useState} from 'react';
import { fetchData } from './apiHandler';

export default function EventPopup({closeFunction,event}){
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
        console.log(formData);
        alert('WAIT')
        formData.id = event.id;
        try{
            await fetchData('/update',formData);
            setTimeout(function() {
                window.location.reload();
            }, 1000);
        }catch(err){
            console.error(err);
            alert('si è verificato un errore');
        }
        //do stuff
    }

    async function handleDelete(e){
        e.preventDefault();
        try{
            await fetchData("/delete",{"id":event.id});
            setTimeout(function() {
                window.location.reload();
            }, 500);
        }catch(err){
            console.error(err);
            alert('si é verificato un errore');
        }
    }

    useEffect(()=>{
        let loading = false;
        if(!loading){
            console.log('test')
            //dostuff
        } 
      return () => {
        loading = true;
      };
    })
    document.querySelectorAll('*').forEach(el => {
        el.style.overflow = 'hidden';
    });
    formData.name = event.people[0];
    formData.worker = event.people[1];
    formData.type = event.description;
    let start = event.start.toInstant();
    start = new Date(start.epochMilliseconds);
    let end = event.end.toInstant();
    end = new Date(end.epochMilliseconds);
    let dateString = start.toISOString();
    formData.startDate = dateString.slice(0,10)
    formData.startTime = start.toLocaleTimeString() 
    formData.endTime = end.toLocaleTimeString()
    formData.phone = event.phone;
    return(
        <>
            <h1 className='cardTitle'>Appuntamento</h1>
            <form className='changeAppointment' onSubmit={handleSubmit}>
                <div className='people'>
                    <label className='formLabel'>
                        Cliente:
                        <input className='formInput' type="text" name="name" defaultValue={formData.name} onChange={handleChange}/>
                    </label>
                    <label className='formLabel'>
                        Telefono:
                        <input className='formInput' type="tel" name="phone" defaultValue={formData.phone} onChange={handleChange} pattern="[0-9]{10}"/>
                    </label>
                    <label className='formLabel'>
                        Gestito da:
                        <input className='formInput' type="text" name="worker" defaultValue={formData.worker} onChange={handleChange}/>
                    </label>
                </div>
                <label className='formLabel'>
                    Cosa:
                    <input className='formInput' type="text" name="type" defaultValue={formData.type} onChange={handleChange}/>
                </label>
                <label className='formLabel'>
                    Giorno:
                    <input className='formInput' type="date" name="date" defaultValue={formData.startDate} onInput={dateChange}/>
                </label>
                <div className='timeSelection'>
                    <label className='formLabel'>
                        Dalle:
                        <input className='formInput' type="time" name="startTime" defaultValue={formData.startTime} onChange={handleChange}/>
                    </label>
                    <label className='formLabel'>
                        Alle:
                        <input className='formInput' type="time" name="endTime" defaultValue={formData.endTime} onChange={handleChange}/>
                    </label>
                </div>
                <button className='submitButton' type="submit">Cambia</button>
            </form>
            <form className='deleteForm' onSubmit={handleDelete}>
                <input type='hidden' value={event.id}/>
                <button className="deleteButton" type='submit'>Elimina</button>
            </form>
        </>
)
}