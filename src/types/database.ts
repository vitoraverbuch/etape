export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export interface Database {
  public: {
    Tables: {
      imobiliarias: {
        Row: {
          id: string
          created_at: string
          nome: string
          cidade: string | null
          contato_responsavel: string | null
          telefone: string | null
          email: string | null
          url: string | null
          api_key: string | null
          finalidade: 'buy' | 'rent' | null
          acesso_imoveis: boolean
          acesso_proprietarios: boolean
          prompt_base: string | null
          modelo_mensagem_padrao: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          nome: string
          cidade?: string | null
          contato_responsavel?: string | null
          telefone?: string | null
          email?: string | null
          url?: string | null
          api_key?: string | null
          finalidade?: 'buy' | 'rent' | null
          acesso_imoveis?: boolean
          acesso_proprietarios?: boolean
          prompt_base?: string | null
          modelo_mensagem_padrao?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          nome?: string
          cidade?: string | null
          contato_responsavel?: string | null
          telefone?: string | null
          email?: string | null
          url?: string | null
          api_key?: string | null
          finalidade?: 'buy' | 'rent' | null
          acesso_imoveis?: boolean
          acesso_proprietarios?: boolean
          prompt_base?: string | null
          modelo_mensagem_padrao?: string | null
        }
      }
      chips: {
        Row: {
          id: string
          created_at: string
          nome: string
          numero: string | null
          instancia: string | null
          api_key: string | null
          ativo: boolean
          conectado: boolean
          chip_auxiliar: boolean
          webhook_envio_mensagem: string | null
          webhook_disparo_campanha: string | null
          webhook_campaign: string | null
          msgs_hora_atual: number
          msgs_hoje: number
          vazao_max_hora: number
          ultimo_lancamento: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          nome: string
          numero?: string | null
          instancia?: string | null
          api_key?: string | null
          ativo?: boolean
          conectado?: boolean
          chip_auxiliar?: boolean
          webhook_envio_mensagem?: string | null
          webhook_disparo_campanha?: string | null
          webhook_campaign?: string | null
          msgs_hora_atual?: number
          msgs_hoje?: number
          vazao_max_hora?: number
          ultimo_lancamento?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          nome?: string
          numero?: string | null
          instancia?: string | null
          api_key?: string | null
          ativo?: boolean
          conectado?: boolean
          chip_auxiliar?: boolean
          webhook_envio_mensagem?: string | null
          webhook_disparo_campanha?: string | null
          webhook_campaign?: string | null
          msgs_hora_atual?: number
          msgs_hoje?: number
          vazao_max_hora?: number
          ultimo_lancamento?: string | null
        }
      }
      campanhas: {
        Row: {
          id: string
          created_at: string
          nome: string
          imobiliaria_id: string | null
          rua: string | null
          numero: string | null
          bairro: string | null
          cidade: string | null
          prompt_campanha: string | null
          link_imovel: string | null
          mensagem_disparo: string | null
          partes: number
          status: 'preparacao' | 'aguardando_verificacao' | 'ativa' | 'pausada' | 'concluida'
          usa_ia: boolean
          data_criacao: string
          data_lancamento: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          nome: string
          imobiliaria_id?: string | null
          rua?: string | null
          numero?: string | null
          bairro?: string | null
          cidade?: string | null
          prompt_campanha?: string | null
          link_imovel?: string | null
          mensagem_disparo?: string | null
          partes?: number
          status?: 'preparacao' | 'aguardando_verificacao' | 'ativa' | 'pausada' | 'concluida'
          usa_ia?: boolean
          data_criacao?: string
          data_lancamento?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          nome?: string
          imobiliaria_id?: string | null
          rua?: string | null
          numero?: string | null
          bairro?: string | null
          cidade?: string | null
          prompt_campanha?: string | null
          link_imovel?: string | null
          mensagem_disparo?: string | null
          partes?: number
          status?: 'preparacao' | 'aguardando_verificacao' | 'ativa' | 'pausada' | 'concluida'
          usa_ia?: boolean
          data_criacao?: string
          data_lancamento?: string | null
        }
      }
      listas_contatos: {
        Row: {
          id: string
          created_at: string
          nome: string
          total_contatos: number
          data: string | null
          criado_por: string | null
          arquivo_url: string | null
          enviada: boolean
        }
        Insert: {
          id?: string
          created_at?: string
          nome: string
          total_contatos?: number
          data?: string | null
          criado_por?: string | null
          arquivo_url?: string | null
          enviada?: boolean
        }
        Update: {
          id?: string
          created_at?: string
          nome?: string
          total_contatos?: number
          data?: string | null
          criado_por?: string | null
          arquivo_url?: string | null
          enviada?: boolean
        }
      }
      contatos_campanha: {
        Row: {
          id: string
          created_at: string
          campanha_id: string
          parte: number
          telefone: string
          nome: string | null
          status_envio: 'pendente' | 'enviado' | 'falhou' | 'respondido'
          enviado_em: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          campanha_id: string
          parte?: number
          telefone: string
          nome?: string | null
          status_envio?: 'pendente' | 'enviado' | 'falhou' | 'respondido'
          enviado_em?: string | null
        }
        Update: {
          id?: string
          campanha_id?: string
          parte?: number
          telefone?: string
          nome?: string | null
          status_envio?: 'pendente' | 'enviado' | 'falhou' | 'respondido'
          enviado_em?: string | null
        }
      }
      conversas: {
        Row: {
          id: string
          created_at: string
          contato_id: number | null
          nome: string | null
          telefone: string
          chip_id: string | null
          campanha_id: string | null
          imobiliaria_id: string | null
          status: 'aberto' | 'positivo' | 'ambiguo' | 'negativo' | 'vizinho' | 'concluido' | 'cancelado'
          ia_ativa: boolean
          favorito: boolean
          ultima_mensagem_em: string | null
          ultima_mensagem_preview: string | null
          rua: string | null
          numero: string | null
          bairro: string | null
          cidade: string | null
          link_referencia: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          contato_id?: number | null
          nome?: string | null
          telefone: string
          chip_id?: string | null
          campanha_id?: string | null
          imobiliaria_id?: string | null
          status?: 'aberto' | 'positivo' | 'ambiguo' | 'negativo' | 'vizinho' | 'concluido' | 'cancelado'
          ia_ativa?: boolean
          favorito?: boolean
          ultima_mensagem_em?: string | null
          ultima_mensagem_preview?: string | null
          rua?: string | null
          numero?: string | null
          bairro?: string | null
          cidade?: string | null
          link_referencia?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          contato_id?: number | null
          nome?: string | null
          telefone?: string
          chip_id?: string | null
          campanha_id?: string | null
          imobiliaria_id?: string | null
          status?: 'aberto' | 'positivo' | 'ambiguo' | 'negativo' | 'vizinho' | 'concluido' | 'cancelado'
          ia_ativa?: boolean
          favorito?: boolean
          ultima_mensagem_em?: string | null
          ultima_mensagem_preview?: string | null
          rua?: string | null
          numero?: string | null
          bairro?: string | null
          cidade?: string | null
          link_referencia?: string | null
        }
      }
      mensagens: {
        Row: {
          id: string
          created_at: string
          conversa_id: string
          direcao: 'enviada' | 'recebida'
          autor: string | null
          conteudo: string
          enviada_em: string
          lida: boolean
        }
        Insert: {
          id?: string
          created_at?: string
          conversa_id: string
          direcao: 'enviada' | 'recebida'
          autor?: string | null
          conteudo: string
          enviada_em?: string
          lida?: boolean
        }
        Update: {
          id?: string
          created_at?: string
          conversa_id?: string
          direcao?: 'enviada' | 'recebida'
          autor?: string | null
          conteudo?: string
          enviada_em?: string
          lida?: boolean
        }
      }
      proprietarios: {
        Row: {
          id: string
          created_at: string
          conversa_id: string | null
          imobiliaria_id: string | null
          nome: string | null
          telefone: string | null
          email: string | null
          dados_imovel: Json | null
          sincronizado_crm: boolean
        }
        Insert: {
          id?: string
          created_at?: string
          conversa_id?: string | null
          imobiliaria_id?: string | null
          nome?: string | null
          telefone?: string | null
          email?: string | null
          dados_imovel?: Json | null
          sincronizado_crm?: boolean
        }
        Update: {
          id?: string
          conversa_id?: string | null
          imobiliaria_id?: string | null
          nome?: string | null
          telefone?: string | null
          email?: string | null
          dados_imovel?: Json | null
          sincronizado_crm?: boolean
        }
      }
      imoveis_mercado: {
        Row: {
          id: string
          created_at: string
          tipo: string | null
          finalidade: string | null
          preco: number | null
          rua: string | null
          numero: string | null
          bairro: string | null
          cidade: string | null
          metragem: number | null
          quartos: number | null
          banheiros: number | null
          vagas: number | null
          imagem_url: string | null
          imobiliaria_origem: string | null
          scraper_origem: string | null
          link_referencia: string | null
          id_interno_global: string | null
          possivel_duplicata: boolean
          oculto: boolean
          novo: boolean
          atualizado_em: string
          visualizado_em: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          tipo?: string | null
          finalidade?: string | null
          preco?: number | null
          rua?: string | null
          numero?: string | null
          bairro?: string | null
          cidade?: string | null
          metragem?: number | null
          quartos?: number | null
          banheiros?: number | null
          vagas?: number | null
          imagem_url?: string | null
          imobiliaria_origem?: string | null
          scraper_origem?: string | null
          link_referencia?: string | null
          id_interno_global?: string | null
          possivel_duplicata?: boolean
          oculto?: boolean
          novo?: boolean
          atualizado_em?: string
          visualizado_em?: string | null
        }
        Update: {
          tipo?: string | null
          finalidade?: string | null
          preco?: number | null
          rua?: string | null
          numero?: string | null
          bairro?: string | null
          cidade?: string | null
          metragem?: number | null
          quartos?: number | null
          banheiros?: number | null
          vagas?: number | null
          imagem_url?: string | null
          imobiliaria_origem?: string | null
          scraper_origem?: string | null
          link_referencia?: string | null
          id_interno_global?: string | null
          possivel_duplicata?: boolean
          oculto?: boolean
          novo?: boolean
          atualizado_em?: string
          visualizado_em?: string | null
        }
      }
      imoveis_campanhas: {
        Row: {
          id: string
          created_at: string
          imovel_id: string | null
          campanha_id: string | null
          id_interno_global: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          imovel_id?: string | null
          campanha_id?: string | null
          id_interno_global?: string | null
        }
        Update: {
          imovel_id?: string | null
          campanha_id?: string | null
          id_interno_global?: string | null
        }
      }
      configuracoes: {
        Row: {
          id: string
          created_at: string
          chave: string
          valor: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          chave: string
          valor?: string | null
        }
        Update: {
          id?: string
          chave?: string
          valor?: string | null
        }
      }
    }
  }
}
