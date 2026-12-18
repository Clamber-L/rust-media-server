//! 校验和计算

use crate::definition::{ChecksumAlgo, Endian};
use crate::error::CodecResult;

/// 计算校验和
pub fn calculate(algo: &ChecksumAlgo, data: &[u8], endian: Option<Endian>) -> CodecResult<Vec<u8>> {
    match algo {
        ChecksumAlgo::Sum8 => {
            let sum: u8 = data.iter().fold(0u8, |acc, &b| acc.wrapping_add(b));
            Ok(vec![sum])
        }
        ChecksumAlgo::Xor8 => {
            let xor: u8 = data.iter().fold(0u8, |acc, &b| acc ^ b);
            Ok(vec![xor])
        }
        ChecksumAlgo::Crc16Modbus => {
            // TODO: 使用 crc crate
            todo!("Implement CRC16-MODBUS")
        }
        ChecksumAlgo::Crc16Ccitt => {
            todo!("Implement CRC16-CCITT")
        }
        ChecksumAlgo::Crc32 => {
            todo!("Implement CRC32")
        }
    }
}

/// 验证校验和
pub fn verify(algo: &ChecksumAlgo, data: &[u8], expected: &[u8], endian: Option<Endian>) -> bool {
    match calculate(algo, data, endian) {
        Ok(actual) => actual == expected,
        Err(_) => false,
    }
}
