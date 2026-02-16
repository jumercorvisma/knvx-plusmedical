import { Injectable, Inject, forwardRef } from '@nestjs/common';
import axios, { AxiosRequestConfig } from 'axios';
import { Entries } from './entities/konvex_entries.entity';
import { CreateEntries } from './entities/konvex_entries_create.entity';
import { RindegastosService } from 'src/rindegastos/rindegastos.service';
import { facturaProveedores } from './facturas.interface';
import { asiento } from './asientos.interface';
import { config } from 'dotenv';


@Injectable()
export class KonvexService {


  constructor (
    @Inject(forwardRef(() => RindegastosService)) private readonly rindegastosService: RindegastosService,
  ) {}



  async createEntry(journalEntryLines: asiento): Promise<any> {

    console.log("entró en la función dónde se crean asientos")

    let Memo = journalEntryLines.Memo

    let JournalEntryLines = journalEntryLines.JournalEntryLines
   
    let sap = journalEntryLines.sap



   try{


        const config: AxiosRequestConfig = {

          method: 'post',
          maxBodyLength: Infinity,
          url: 'https://api.getkonvex.com/core/api/payroll/journal-entries',
          headers: {

            'X-Secret': process.env.X_SECRET,
            'x-software': process.env.X_SOFTWARE, 
            'x-testing': 'true', 
            'accept': 'application/json',
            'x-db': process.env.X_DB,
            'x-user': process.env.X_USER,
            'x-apikey': process.env.X_APIKEY,
            'x-url': process.env.X_URL
          },
          data: {
                Memo: Memo ,
                
                JournalEntryLines: JournalEntryLines,
                
                sap:  sap
              
              }
          }

        ;

        console.log('esta es la entrada que se va a crear' + config)
        let resp = await axios.request<CreateEntries[]>(config)

        console.log(resp.data)

        return resp.data
    

  
      } catch (error: any){
        if (error.response) {
          console.log(error)
 
        // Muestra la respuesta del servidor (esto contiene el mensaje del error 500)
          console.error("Respuesta del servidor (500):", error.response.data);
        } else {
          
          console.error("Error de red/configuración:", error.message);
        }

      return error




      };
    }




}



