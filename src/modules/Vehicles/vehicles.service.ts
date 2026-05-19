import { pool } from "../../config/db";

const createVehicle = async(vehicle_name:string, type:string, registration_number:string, daily_rent_price:string,availability_status:string)=>{
    const result = await pool.query(
          `INSERT INTO vehicles(vehicle_name, type, registration_number, daily_rent_price, availability_status)
           VALUES($1, $2, $3, $4, $5)
           RETURNING *`,
          [vehicle_name, type, registration_number, daily_rent_price, availability_status]
        );
        return result;
}

const getVehicle =async()=>{
    const result = await pool.query(`SELECT * FROM vehicles`);
    return result;
}

const getSingleVehicle =async(id:string)=>{
    const result = await pool.query(
      `SELECT * FROM vehicles WHERE id=$1`,
      [id]
    );
     return result;
}

// const updateVehicle = async(vehicle_name:string, type:string, registration_number:string, daily_rent_price:string,availability_status:string, id:string)=>{
    
//     const result = await pool.query(
//       `UPDATE vehicles 
//        SET vehicle_name=$1, type=$2, registration_number=$3, daily_rent_price=$4, availability_status=$5
//        WHERE id=$6
//        RETURNING *`,
//       [vehicle_name, type, registration_number, daily_rent_price, availability_status, id]
//     );
//     return result;
// }

const updateVehicle = async (vehicle_name: string, type: string, registration_number: string, daily_rent_price: string, availability_status: string, id: string) => {
 
  // ✅ FIX: COALESCE দিয়ে partial update — শুধু যা পাঠানো হয়েছে সেটাই update হবে
  // আগে সব field একসাথে replace হতো, এখন শুধু দেওয়া field গুলো update হবে
  const result = await pool.query(
    `UPDATE vehicles
     SET
       vehicle_name = COALESCE($1, vehicle_name),
       type = COALESCE($2, type),
       registration_number = COALESCE($3, registration_number),
       daily_rent_price = COALESCE($4, daily_rent_price),
       availability_status = COALESCE($5, availability_status)
     WHERE id = $6
     RETURNING *`,
    [vehicle_name, type, registration_number, daily_rent_price, availability_status, id]
  );
  return result;
};


const deleteVehicle = async (id: string) => {

  // Active booking check
  const { rows } = await pool.query(
    `SELECT id FROM bookings WHERE vehicle_id = $1 AND status = 'active'`,[id]
  );

  // Active booking থাকলে delete হবে না
  if (rows.length) {
    throw new Error(
      "Vehicle cannot be deleted because of active bookings"
    );
  }
  // Vehicle delete
  return await pool.query(
    `DELETE FROM vehicles WHERE id = $1 RETURNING *`,[id]
  );
};


export const vehicleServices = {

    createVehicle,
    getVehicle,
    getSingleVehicle,
    updateVehicle,
    deleteVehicle,
    

}