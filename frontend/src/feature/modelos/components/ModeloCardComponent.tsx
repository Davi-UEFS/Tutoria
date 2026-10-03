import React from 'react';
import { useNavigate } from 'react-router-dom';

export interface ModeloCardData {
    id: string;
    nome: string;
    codigoDisciplina: string;
    quantidadeCriterios: number;
}

interface ModeloCardProps {
    modelo: ModeloCardData;
}

export const ModeloCardComponent: React.FC<ModeloCardProps> = ({ modelo }) => {
    const navigate = useNavigate();

    return (
        <div className="modelo-card">
            <div className="modelo-info">
                <span className="modelo-codigo">{modelo.codigoDisciplina}</span>
                <h4 className="modelo-nome">{modelo.nome}</h4>
                <p className="modelo-criterios-count">
                    {modelo.quantidadeCriterios} {modelo.quantidadeCriterios === 1 ? 'critério' : 'critérios'}
                </p>
            </div>

            <button
                type="button"
                className="btn-editar-modelo"
                onClick={() => navigate(`/admin/modelos/editar/${modelo.id}`)}
            >
                Editar
            </button>

            <style>{`
        .modelo-card {
          background: #ffffff;
          border: 1px solid #eef2f5;
          border-radius: 14px;
          padding: 14px 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.03);
          margin-bottom: 12px;
        }
        .modelo-info {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .modelo-codigo {
          font-size: 0.75rem;
          font-weight: 700;
          color: #0b69a3;
        }
        .modelo-nome {
          font-size: 0.95rem;
          font-weight: 700;
          color: #2b3940;
          margin: 0;
        }
        .modelo-criterios-count {
          font-size: 0.8rem;
          color: #8c9ba5;
          margin: 0;
        }
        .btn-editar-modelo {
          background: transparent;
          border: 1px solid #0b69a3;
          color: #0b69a3;
          padding: 6px 14px;
          border-radius: 8px;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.2s;
        }
        .btn-editar-modelo:hover {
          background: #e1f0fa;
        }
      `}</style>
        </div>
    );
};