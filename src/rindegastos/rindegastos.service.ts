import { Injectable, Inject, forwardRef } from '@nestjs/common';
import axios, { AxiosRequestConfig } from 'axios';
import { KonvexService } from 'src/konvex/konvex.service';
import { CreateExpense } from './entities/gasto.entity';
import { ExpenseReport } from './entities/rindegasto.entity';
import { facturaProveedores } from 'src/konvex/facturas.interface';
import { asiento } from 'src/konvex/asientos.interface';
import { stringify } from 'querystring';

@Injectable()
export class RindegastosService {

  constructor (
    @Inject(forwardRef(() => KonvexService)) private readonly konvexService: KonvexService,
  ) {}

//Esta función es la principal, pues consulta los informes, gastos (con las dos funciones creadas para eso) 
// y hace el arreglo para enviarlos como entradas diarías (asientos contables) a SAP
  async arrangeEntries(dateSince: Date, reportId: string) {
    console.log("hola")
    try{
 
    let informesConsultados: any = await this.findAll(dateSince, reportId);
    var report = informesConsultados;
    let gestion = report.ExpenseReports.ExtraFields.find(field => field.Name === "Tipo de Gestión")?.Code.toString();
    var expenses = await this.findExpenses(dateSince, reportId); // Obtener las líneas de gasto por ID del informe


      await this.createEntries(expenses, report, gestion)


  

  return 'Sincronización finalizada' ;

  //Si hay un error se captura para dejar el log en el historial del informe
    } catch (error:any){

      return error

    };
}

//Esta función busca en rindegastos los reportes por id
  async findAll(dateSince: Date, reportId: string): Promise<ExpenseReport[]> {
    console.log("entro a findall")
    await new Promise(resolve => setTimeout(resolve, 20000))
    try{
        const config: AxiosRequestConfig = {
          method: 'get',
          maxBodyLength: Infinity,
          //Solo se consultan informes cerrados que no esten integrados
          url: 'https://api.rindegastos.com/v2/getExpenseReport?Id='+reportId,
          headers: {
            'Authorization': 'Bearer '+ process.env.RG_APIKEY,
            'Content-Type': 'application/json'
          }
        }

        const resp = await axios.request<ExpenseReport[]>(config)
        console.log(config)
        console.log(resp.data)
        return resp.data;

      
    } catch (error: any) {

      return error
    }

}

//Esta función obtiene el detalle de los gastos asociados a los reportes consultados
  async findExpenses(dateSince: Date, reportID: string){
    console.log("entró a findExpenses")
    await new Promise(resolve => setTimeout(resolve, 20000))
    try{

     const config: AxiosRequestConfig = {
        method: 'get',
        maxBodyLength: Infinity,
        //Se consultan solo gastos aprobados
        url: 'https://api.rindegastos.com/v1/getExpenses?Status=1&ReportId='+reportID+'&Since='+"1900-01-01"+'&IntegrationStatus=0',
        headers: {
          'Authorization': 'Bearer '+ process.env.RG_APIKEY,
          'Content-Type': 'application/json'
        }
      }
  
      const resp = await axios.request<CreateExpense[]>(config)
      console.log(resp.data)
      return resp.data;
      

    }catch (error: any){

      console.log(error)

      return error

    }


}

//Con el informe, esta función itera el arreglo de gastos y separa aquellos
//para saber como contabilizar dependiento del "Tipo de gestión"
async createEntries(expenses: any, report: any, gestion: any){


//Primero los datos de cabecera


  const journalEntryLines = {
          Memo: gestion + " " + report.ExpenseReports.ReportNumber.toString() + " " + report.ExpenseReports.Employee.Name.toString() + ". " + report.ExpenseReports.Note,//"3FXR 1686 TATIANA BAHAMONDES",
          JournalEntryLines: [] as any[],
            sap: {
              Reference: report.ExpenseReports.Id.toString(),//"10617112",
              Reference2: report.ExpenseReports.ReportNumber.toString(),//"1686"
            }
       };

//a continuación la iteración para las lineas
      for (var g of expenses['Expenses']) {
        
            await new Promise(resolve => setTimeout(resolve, 20000))

            //Busca el tipo de documento asociado al gasto, ya que si es factura o boleta de honorario tiene que crear otros asientos apartes para eso

            var tipoDoc = g.ExtraFields.find(field => field.Name === "Tipo de Documento")?.Code
            console.log("tipo de documento es " + tipoDoc)
      

           //Según el tipo de doc se define que cuenta se usa para la línea del débito, ya sea la AccountCode
           //con la categoría del gasto, o el shortName con el proveedor

            if (tipoDoc !== 'BH' && tipoDoc !== '33' && tipoDoc !== '34'){
         
              
              journalEntryLines.JournalEntryLines.push(

                    {
                      AccountCode: g.CategoryCode,//"62010306",
                      Debit: g.OriginalAmount.toString(),
                      Credit: "0",
                      LineMemo: gestion + " " + report.ExpenseReports.ReportNumber + ". " + report.ExpenseReports.Employee.Name + ". " + g.Note,//"3FXR 1686 TATIANA BAHAMONDES-Servicio ejecutivo, transporte de personal",
              
                    }
              )
                  
             }

            if (tipoDoc === 'BH' && tipoDoc === '33' && tipoDoc === '34'){
      
              
              journalEntryLines.JournalEntryLines.push(

                    {
                      ShortName: g.ExtraFields.find(field => field.Name === "Proveedor SAP")?.Value,//"62010306",
                      Debit: g.OriginalAmount.toString(),
                      Credit: "0",
                      LineMemo: gestion + " " + report.ExpenseReports.ReportNumber + ". " + report.ExpenseReports.Employee.Name + ". " + g.Note,//"3FXR 1686 TATIANA BAHAMONDES-Servicio ejecutivo, transporte de personal",
                     
                    }
                  )
              }
                
            }

              console.log("Lineas debito ingresadas")

            if (gestion === 'TC'){

                  journalEntryLines.JournalEntryLines.push(
                    {
                      AccountCode: g.ExtraFields.find(field => field.Name === "Cuenta TC")?.Code,
                      Debit: "0",
                      Credit: report.ReportTotalApproved,
                      LineMemo: gestion + " " + report.ExpenseReports.ReportNumber + " " + report.ExpenseReports.Employee.Name + " " + report.ExpenseReports.Note, //"4FXR 1686 TATIANA BAHAMONDES-Taxi fare"
                    }
                  )


              }

              if (gestion == 'V' && gestion == 'FxR' && gestion == 'REEM') {

                  journalEntryLines.JournalEntryLines.push(
                    {
                      ShortName: report.ExpenseReports.Employee.Number.toString(),
                      Debit: "0",
                      Credit: report.ReportTotalApproved,
                      LineMemo: gestion + " " + report.ExpenseReports.ReportNumber + " " + report.ExpenseReports.Employee.Name + " " + report.ExpenseReports.Note, //"4FXR 1686 TATIANA BAHAMONDES-Taxi fare"
                    }
                  )


              }

      


        console.log("Linea del credito ingresada")

   
        
        await this.konvexService.createEntry(journalEntryLines)


        
    

  return journalEntryLines
      
}



}


//Pendientes
