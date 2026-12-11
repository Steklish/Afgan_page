import { X, BookOpen, Music, MapPin, FileText } from 'lucide-react';
import { assetUrl } from '../config/assets';
import yarovoiPhoto from '../assets/514-yarovoi.jpg';
import kozlovYarovoiPhoto from '../assets/541-3_kozlov_yarovoi.jpg';

export type SectionKey = 'biography' | 'audio' | 'memory' | 'sources';

interface ContestModalProps {
  activeModal: SectionKey | null;
  onClose: () => void;
}

export function ContestModal({ activeModal, onClose }: ContestModalProps) {
  if (!activeModal) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            {activeModal === 'biography' && <BookOpen size={20} color="#ef4444" />}
            {activeModal === 'audio' && <Music size={20} color="#ef4444" />}
            {activeModal === 'memory' && <MapPin size={20} color="#ef4444" />}
            {activeModal === 'sources' && <FileText size={20} color="#ef4444" />}
            <h2>
              {activeModal === 'biography' && 'Биографический портрет и боевой путь'}
              {activeModal === 'audio' && 'Историческая справка: «Голубые береты»'}
              {activeModal === 'memory' && 'Увековечение памяти о земляке'}
              {activeModal === 'sources' && 'Использованные источники и архивные фонды'}
            </h2>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="Закрыть">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {activeModal === 'biography' && (
            <div>
              <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: '1rem' }}>
                <img
                  src={assetUrl('./images/hero_photo.png')}
                  alt="Алексей Рэмович Козлов"
                  onError={(e) => {
                    (e.currentTarget as HTMLElement).style.display = 'none';
                  }}
                  style={{
                    width: '150px',
                    height: '200px',
                    objectFit: 'cover',
                    borderRadius: '8px',
                    border: '1px solid rgba(255,255,255,0.2)',
                    boxShadow: '0 6px 18px rgba(0,0,0,0.6)'
                  }}
                />
                <div style={{ flex: '1 1 240px' }}>
                  <p>
                    <strong>Козлов Алексей Рэмович</strong> (род. 18 ноября 1964 г., Гомель, Новобелица) —
                    гвардии рядовой, пулеметчик 4-й парашютно-десантной роты 350-го гвардейского
                    парашютно-десантного Краснознаменного ордена Суворова полка 103-й Витебской гвардейской
                    дивизии ВДВ («полтинник»).
                  </p>
                  <p style={{ marginTop: '0.65rem' }}>
                    С октября 1984 по апрель 1986 гг. выполнял интернациональный долг в Афганистане.
                    Участвовал в сложнейших десантных операциях на перевалах Гиндукуша и в Панджшере.
                    За мужество и спасение раненых в бою на Гардезской дороге награжден медалью «За отвагу».
                  </p>
                  <p style={{ marginTop: '0.65rem' }}>
                    Является летописцем первого состава легендарного ансамбля ВДВ «Голубые береты»
                    (с ноября 1985 года).
                  </p>
                </div>
              </div>
              <div className="modal-note">
                Архивная фотография: <code>public/images/hero_photo.png</code>.
              </div>
            </div>
          )}

          {activeModal === 'audio' && (
            <div>
              <p>
                Увлечение фотографией позволило Алексею Козлову стать членом легендарного
                вокально-инструментального ансамбля «Голубые береты». Во время беседы с нами он
                отшутился, что в детстве на него в лесу напали медведи и оттоптали уши, поэтому его
                слух оставляет желать лучшего. Но так как он был хорошим фотографом, музыканты
                попросили его освещать их деятельность.
              </p>

              <p style={{ marginTop: '0.7rem' }}>
                Комсоргу 350-го полка 103-й Витебской дивизии ВДВ ст. лейтенанту Сергею Яровому
                поручили подготовить концерт самодеятельного ансамбля. В качестве приза была обещана
                музыкальная аппаратура, присланная в подарок от ВЛКСМ Белоруссии. Первый концерт
                состоялся 19 ноября 1985 г. в Кабуле. Они исполняли песни «Машины времени»,
                Леонтьева, Муромова. Пели, что знали, что было на слуху: репетировать было некогда
                — все самодеятельные музыканты воевали.
              </p>

              <p style={{ marginTop: '0.7rem' }}>
                Первой собственной песней «Голубых беретов» стала «Память». Её написал старший
                прапорщик Олег Гонцов. Он же был главным солистом ансамбля до июля 1987 года.
              </p>

              <p style={{ marginTop: '0.7rem' }}>
                Алексей Козлов до сих пор дружит с музыкантами ансамбля, а Сергей Фёдорович Яровой —
                частый гость в нашем городе.
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '0.85rem',
                  marginTop: '1rem'
                }}
              >
                <figure style={{ margin: 0 }}>
                  <img
                    src={yarovoiPhoto}
                    alt="Сергей Фёдорович Яровой"
                    style={{
                      width: '100%',
                      height: '210px',
                      objectFit: 'cover',
                      borderRadius: '8px',
                      border: '1px solid rgba(255,255,255,0.2)',
                      boxShadow: '0 6px 18px rgba(0,0,0,0.55)'
                    }}
                  />
                  <figcaption style={{ fontSize: '0.75rem', opacity: 0.8, marginTop: '0.35rem', textAlign: 'center' }}>
                    Сергей Фёдорович Яровой
                  </figcaption>
                </figure>

                <figure style={{ margin: 0 }}>
                  <img
                    src={kozlovYarovoiPhoto}
                    alt="Алексей Козлов и Сергей Яровой"
                    style={{
                      width: '100%',
                      height: '210px',
                      objectFit: 'cover',
                      borderRadius: '8px',
                      border: '1px solid rgba(255,255,255,0.2)',
                      boxShadow: '0 6px 18px rgba(0,0,0,0.55)'
                    }}
                  />
                  <figcaption style={{ fontSize: '0.75rem', opacity: 0.8, marginTop: '0.35rem', textAlign: 'center' }}>
                    Алексей Козлов и Сергей Яровой
                  </figcaption>
                </figure>
              </div>
            </div>
          )}

          {activeModal === 'memory' && (
            <div>
              <p>
                <strong>Память в граните, делах и фотоснимках:</strong>
              </p>
              <ul style={{ paddingLeft: '1.25rem', marginTop: '0.6rem', lineHeight: '1.75' }}>
                <li>
                  <strong>Музей истории печати и фотографии Гомеля:</strong> персональная выставка
                  «Афганский репортаж» к 35-летию вывода войск (февраль 2024 г.);
                </li>
                <li>
                  <strong>Центральный музей Вооруженных Сил РФ (Москва):</strong> авторские негативы и снимки
                  А. Р. Козлова приняты на постоянное хранение в государственные фонды;
                </li>
                <li>
                  <strong>Музей боевой славы СШ № 2 им. Г. М. Склезнёва (Гомель):</strong> постоянная
                  экспозиция «Мгновения войны»;
                </li>
                <li>
                  <strong>Уроки мужества и диалоговые площадки:</strong> ежегодные памятные встречи с
                  учащимися Гомельского государственного областного лицея (ГГОЛ).
                </li>
              </ul>
            </div>
          )}

          {activeModal === 'sources' && (
            <div>
              <div
                style={{
                  background: 'rgba(217, 119, 6, 0.12)',
                  borderLeft: '3px solid #d97706',
                  borderRadius: '4px',
                  padding: '0.65rem 0.85rem',
                  marginBottom: '0.9rem',
                  lineHeight: '1.6'
                }}
              >
                Вести дневники и записи, а тем более фотографировать, в условиях военного времени
                строго запрещалось. Поэтому материалы из личного архива воина-интернационалиста
                Алексея Козлова уникальны. Это — ожившие страницы истории. Сегодня их можно увидеть
                на выставке «Афганский репортаж» в музее истории печати и фотографии города Гомеля.
              </div>
              <p>Список документальных источников исследования (п. 5.3 условий конкурса):</p>
              <ul style={{ paddingLeft: '1.25rem', marginTop: '0.6rem', fontSize: '0.88rem', lineHeight: '1.75' }}>
                <li>Личный фотоархив и негативы воина-интернационалиста А. Р. Козлова (сканирование и обработка: Евгений Козлов);</li>
                <li>Материалы музейной экспозиции «Афганский репортаж» Музея истории печати и фотографии Гомеля (2024 г.);</li>
                <li>Фонды музея боевой и трудовой славы СШ № 2 им. Г. М. Склезнёва г. Гомеля;</li>
                <li>Публикации газеты «Гомельская праўда» (выпуски 2014 г. и 2024 г., материалы Т. Гречко, Д. Радзивона);</li>
                <li>Журнал специального назначения «Спецназ» (статья «С калашниковым на плече и дзержинским на груди»);</li>
                <li>Материалы архива 350-го гвардейского парашютно-десантного полка 103-й гв. ВДД.</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
